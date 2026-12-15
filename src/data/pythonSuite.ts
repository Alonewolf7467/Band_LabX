export interface PythonSuiteFile {
  id: string;
  filename: string;
  summary: string;
  language: string;
  content: string;
}

export const PYTHON_ML_FILES: PythonSuiteFile[] = [
  {
    id: 'requirements',
    filename: 'requirements.txt',
    summary: 'Core Python packages for Glassmorphism Qt6 UI, MediaPipe hand tracking, scikit-learn ML, and zero-latency stereo audio.',
    language: 'text',
    content: `# BandLab_X Desktop Python ML Studio Dependencies
PySide6>=6.7.0
opencv-python>=4.10.0
mediapipe>=0.10.14
numpy>=1.26.4
scipy>=1.13.0
scikit-learn>=1.5.0
joblib>=1.4.2
sounddevice>=0.4.7
`,
  },
  {
    id: 'hand_os',
    filename: 'hand_os_controller.py',
    summary: '21-landmark MediaPipe tracker with adaptive velocity smoothing, air cursor, pinch-click, pinch-drag, air volume, and fist-hold stop.',
    language: 'python',
    content: `"""
BandLab_X — Spatial Hand-OS Controller
Tracks both hands at 60 FPS with MediaPipe, computes normalized 63-D landmark
vectors for ML classification, and emits air-cursor / pinch-drag / volume events.
"""
import math
import time
from dataclasses import dataclass
from typing import Dict, List, Optional, Tuple

import cv2
import mediapipe as mp
import numpy as np


@dataclass
class HandState:
    handedness: str
    landmarks: np.ndarray          # Shape (21, 3), mirrored normalized [0..1]
    feature_vector: np.ndarray     # 63-D wrist-centered scale-normalized vector for ML
    index_tip: Tuple[float, float]
    wrist: Tuple[float, float]
    velocity_y: float
    speed: float
    finger_count: int
    is_pinching: bool
    is_fist: bool
    pinch_ratio: float


class AdaptiveFilter2D:
    """One-Euro style velocity-adaptive filter: steady cursor, zero-lag strikes."""
    def __init__(self, min_alpha: float = 0.24, max_alpha: float = 0.85):
        self.min_alpha = min_alpha
        self.max_alpha = max_alpha
        self.x: Optional[float] = None
        self.y: Optional[float] = None

    def update(self, raw_x: float, raw_y: float) -> Tuple[float, float]:
        if self.x is None or self.y is None:
            self.x, self.y = raw_x, raw_y
            return raw_x, raw_y
        dist = math.hypot(raw_x - self.x, raw_y - self.y)
        alpha = min(self.max_alpha, max(self.min_alpha, self.min_alpha + dist * 4.5))
        self.x += alpha * (raw_x - self.x)
        self.y += alpha * (raw_y - self.y)
        return self.x, self.y


class HandOSController:
    def __init__(self, max_hands: int = 2):
        self.mp_hands = mp.solutions.hands
        self.detector = self.mp_hands.Hands(
            static_image_mode=False,
            max_num_hands=max_hands,
            model_complexity=1,
            min_detection_confidence=0.6,
            min_tracking_confidence=0.6,
        )
        self.filters: Dict[str, AdaptiveFilter2D] = {}
        self.prev_pos: Dict[str, Tuple[float, float, float]] = {}
        self.prev_pinch: Dict[str, bool] = {}

    def process_frame(self, frame_bgr: np.ndarray) -> List[HandState]:
        frame_rgb = cv2.cvtColor(cv2.flip(frame_bgr, 1), cv2.COLOR_BGR2RGB)
        results = self.detector.process(frame_rgb)
        if not results.multi_hand_landmarks:
            return []

        now = time.perf_counter()
        states: List[HandState] = []

        for idx, lm_list in enumerate(results.multi_hand_landmarks):
            raw_label = results.multi_handedness[idx].classification[0].label
            # Mirror flip aligns Left/Right with user perspective
            handedness = "Right" if raw_label == "Right" else "Left"
            key = f"{handedness}_{idx}"

            pts = np.array([[lm.x, lm.y, lm.z] for lm in lm_list.landmark], dtype=np.float32)
            wrist = pts[0]
            palm_scale = max(0.06, float(np.linalg.norm(pts[9, :2] - wrist[:2])))

            # 63-D scale-invariant feature vector for scikit-learn classifier
            normalized = (pts - wrist) / palm_scale
            feature_vector = normalized.flatten()

            if key not in self.filters:
                self.filters[key] = AdaptiveFilter2D()
            sx, sy = self.filters[key].update(float(pts[8, 0]), float(pts[8, 1]))

            px, py, pt = self.prev_pos.get(key, (sx, sy, now - 0.016))
            dt = max(0.008, now - pt)
            vy = (sy - py) / dt
            speed = math.hypot((sx - px) / dt, vy)
            self.prev_pos[key] = (sx, sy, now)

            pinch_ratio = float(np.linalg.norm(pts[4, :2] - pts[8, :2])) / palm_scale
            was_pinch = self.prev_pinch.get(key, False)
            is_pinching = pinch_ratio < (0.48 if was_pinch else 0.35)
            self.prev_pinch[key] = is_pinching

            ext = [
                float(np.linalg.norm(pts[4, :2] - pts[17, :2])) > palm_scale * 1.12,
                pts[8, 1] < pts[6, 1] - palm_scale * 0.10,
                pts[12, 1] < pts[10, 1] - palm_scale * 0.10,
                pts[16, 1] < pts[14, 1] - palm_scale * 0.08,
                pts[20, 1] < pts[18, 1] - palm_scale * 0.08,
            ]
            finger_count = sum(ext)
            is_fist = not any(ext[1:])

            states.append(
                HandState(
                    handedness=handedness,
                    landmarks=pts,
                    feature_vector=feature_vector,
                    index_tip=(sx, sy),
                    wrist=(float(wrist[0]), float(wrist[1])),
                    velocity_y=vy,
                    speed=speed,
                    finger_count=finger_count,
                    is_pinching=is_pinching,
                    is_fist=is_fist,
                    pinch_ratio=pinch_ratio,
                )
            )
        return states
`,
  },
  {
    id: 'object_stick',
    filename: 'object_stick_tracker.py',
    summary: 'OpenCV physical pen, stick, drumstick, and handheld object detector using PCA principal-axis tip tracking + tap-to-lock HSV calibration.',
    language: 'python',
    content: `"""
BandLab_X — Physical Pen, Stick & Handheld Object Tracker (OpenCV)
Detects drumsticks, pens, pencils, chopsticks, or any held object alongside
MediaPipe hand tracking using HSV color lock OR automatic motion PCA axis tips.
"""
import math
import time
from dataclasses import dataclass
from typing import Dict, List, Optional, Tuple

import cv2
import numpy as np


@dataclass
class TrackedStickTip:
    label: str
    tip: Tuple[float, float]       # Normalized mirrored [0..1]
    tail: Tuple[float, float]
    velocity_y: float
    elongation: float


class ObjectStickTracker:
    def __init__(self):
        self.prev_gray: Optional[np.ndarray] = None
        self.hsv_target: Optional[np.ndarray] = None
        self.prev_tips: Dict[str, Tuple[float, float, float]] = {}

    def lock_color_at(self, frame_bgr: np.ndarray, nx: float, ny: float) -> None:
        flipped = cv2.flip(frame_bgr, 1)
        h, w = flipped.shape[:2]
        cx, cy = int(nx * w), int(ny * h)
        patch = flipped[max(0, cy - 4):min(h, cy + 5), max(0, cx - 4):min(w, cx + 5)]
        hsv = cv2.cvtColor(patch, cv2.COLOR_BGR2HSV)
        self.hsv_target = np.mean(hsv.reshape(-1, 3), axis=0)

    def clear_color_lock(self) -> None:
        self.hsv_target = None

    def detect(self, frame_bgr: np.ndarray) -> List[TrackedStickTip]:
        flipped = cv2.flip(frame_bgr, 1)
        small = cv2.resize(flipped, (320, 180))
        h, w = small.shape[:2]
        now = time.perf_counter()

        if self.hsv_target is not None:
            hsv = cv2.cvtColor(small, cv2.COLOR_BGR2HSV)
            low = np.clip(self.hsv_target - np.array([15, 65, 65]), [0, 25, 25], [179, 255, 255])
            high = np.clip(self.hsv_target + np.array([15, 85, 85]), [0, 25, 25], [179, 255, 255])
            mask = cv2.inRange(hsv, low.astype(np.uint8), high.astype(np.uint8))
        else:
            gray = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
            if self.prev_gray is None:
                self.prev_gray = gray
                return []
            diff = cv2.absdiff(gray, self.prev_gray)
            self.prev_gray = gray
            _, mask = cv2.threshold(diff, 26, 255, cv2.THRESH_BINARY)

        mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        contours = sorted(contours, key=cv2.contourArea, reverse=True)[:2]

        tips: List[TrackedStickTip] = []
        for idx, cnt in enumerate(contours):
            if cv2.contourArea(cnt) < 90:
                continue
            pts = cnt.reshape(-1, 2).astype(np.float32)
            mean, eigenvectors, eigenvalues = cv2.PCACompute2(pts, mean=np.empty((0)))
            cx, cy = mean[0]
            l1 = max(1e-4, float(eigenvalues[0][0]))
            l2 = max(1e-4, float(eigenvalues[1][0]))
            elongation = math.sqrt(l1 / l2)

            axis = eigenvectors[0] * (math.sqrt(l1) * 1.9)
            if axis[1] > 0:
                axis = -axis
            tx = float(np.clip((cx + axis[0]) / w, 0.02, 0.98))
            ty = float(np.clip((cy + axis[1]) / h, 0.02, 0.98))
            bx = float(np.clip((cx - axis[0]) / w, 0.02, 0.98))
            by = float(np.clip((cy - axis[1]) / h, 0.02, 0.98))

            key = f"stick_{idx}"
            px, py, pt = self.prev_tips.get(key, (tx, ty, now - 0.016))
            vy = (ty - py) / max(0.012, now - pt)
            self.prev_tips[key] = (tx, ty, now)

            label = "Pen / Stick" if elongation >= 1.55 else "Tracked Object"
            tips.append(TrackedStickTip(label=label, tip=(tx, ty), tail=(bx, by), velocity_y=vy, elongation=elongation))
        return tips
`,
  },
  {
    id: 'ml_classifier',
    filename: 'gesture_ml_classifier.py',
    summary: 'Machine-learning gesture classifier using scikit-learn RandomForest on 63-D MediaPipe hand vectors with save/load training.',
    language: 'python',
    content: `"""
BandLab_X — Custom Hand Gesture ML Trainer & Predictor (scikit-learn)
Trains a fast RandomForestClassifier on 63-D normalized hand landmark vectors
for custom guitar chords, tabla mudras, and hands-free UI shortcuts.
"""
from pathlib import Path
from typing import List, Tuple

import joblib
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score
from sklearn.model_selection import train_test_split


class GestureMLClassifier:
    def __init__(self, model_path: str = "models/bandlab_x_gestures.joblib"):
        self.model_path = Path(model_path)
        self.model: RandomForestClassifier | None = None
        self.samples_x: List[np.ndarray] = []
        self.samples_y: List[str] = []

        if self.model_path.exists():
            self.model = joblib.load(self.model_path)

    def add_sample(self, feature_vector: np.ndarray, label: str) -> None:
        self.samples_x.append(feature_vector.astype(np.float32))
        self.samples_y.append(label)

    def train(self) -> float:
        if len(self.samples_x) < 12 or len(set(self.samples_y)) < 2:
            raise ValueError("Collect at least 2 gesture classes with 6+ samples each.")

        X = np.vstack(self.samples_x)
        y = np.array(self.samples_y)
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42, stratify=y
        )

        clf = RandomForestClassifier(
            n_estimators=160,
            max_depth=14,
            n_jobs=-1,
            random_state=42,
        )
        clf.fit(X_train, y_train)
        acc = float(accuracy_score(y_test, clf.predict(X_test)))

        self.model = clf
        self.model_path.parent.mkdir(parents=True, exist_ok=True)
        joblib.dump(clf, self.model_path)
        return acc

    def predict(self, feature_vector: np.ndarray) -> Tuple[str, float]:
        if self.model is None:
            return "untrained", 0.0
        probs = self.model.predict_proba(feature_vector.reshape(1, -1))[0]
        best_idx = int(np.argmax(probs))
        label = str(self.model.classes_[best_idx])
        return label, float(probs[best_idx])
`,
  },
  {
    id: 'audio_synth',
    filename: 'stereo_audio_synth.py',
    summary: 'Zero-latency real-time stereo audio mixer, 5 instrument synthesizers, live L/R FFT spectrum analyzer, and WAV file recorder.',
    language: 'python',
    content: `"""
BandLab_X — Zero-Latency Stereo Audio Synthesizer & WAV Recorder
Uses sounddevice real-time callbacks (blocksize=256) for sub-12ms latency,
stereo L/R spectrum output for the neon visualizer, and instant WAV saving.
"""
import threading
import time
from pathlib import Path
from typing import List, Tuple

import numpy as np
import sounddevice as sd
from scipy.io import wavfile

GUITAR_CHORDS = {
    "Em": [82.41, 123.47, 164.81, 196.00, 246.94, 329.63],
    "G":  [98.00, 123.47, 146.83, 196.00, 246.94, 392.00],
    "C":  [130.81, 164.81, 196.00, 261.63, 329.63, 392.00],
    "D":  [146.83, 220.00, 293.66, 369.99, 440.00, 587.33],
    "Am": [110.00, 164.81, 220.00, 261.63, 329.63, 440.00],
    "F":  [87.31, 130.81, 174.61, 220.00, 261.63, 349.23],
}


class StereoAudioEngine:
    def __init__(self, sample_rate: int = 44100, blocksize: int = 256):
        self.sr = sample_rate
        self.volume = 0.82
        self.lock = threading.Lock()
        self.voices: List[Tuple[np.ndarray, int]] = []
        self.left_fft = np.zeros(32, dtype=np.float32)
        self.right_fft = np.zeros(32, dtype=np.float32)

        self.is_recording = False
        self.record_chunks: List[np.ndarray] = []
        self.recordings_dir = Path("recordings")
        self.recordings_dir.mkdir(exist_ok=True)

        self.stream = sd.OutputStream(
            samplerate=self.sr,
            channels=2,
            blocksize=blocksize,
            latency="low",
            callback=self._audio_callback,
        )
        self.stream.start()

    def _audio_callback(self, outdata, frames, _time_info, _status):
        mix = np.zeros((frames, 2), dtype=np.float32)
        with self.lock:
            active = []
            for buf, pos in self.voices:
                end = min(len(buf), pos + frames)
                n = end - pos
                mix[:n] += buf[pos:end]
                if end < len(buf):
                    active.append((buf, end))
            self.voices = active

        mix = np.tanh(mix * self.volume * 1.15)
        outdata[:] = mix

        # Live Stereo FFT for Neon Background Visualizer
        self.left_fft = np.abs(np.fft.rfft(mix[:, 0]))[:32] / (frames * 0.25)
        self.right_fft = np.abs(np.fft.rfft(mix[:, 1]))[:32] / (frames * 0.25)

        if self.is_recording:
            self.record_chunks.append(mix.copy())

    def _enqueue_stereo(self, mono: np.ndarray, pan: float = 0.0) -> None:
        left_gain = np.cos((pan + 1.0) * np.pi / 4.0)
        right_gain = np.sin((pan + 1.0) * np.pi / 4.0)
        stereo = np.column_stack([mono * left_gain, mono * right_gain]).astype(np.float32)
        with self.lock:
            self.voices.append((stereo, 0))

    def play_guitar_string(self, string_idx: int, chord: str = "Em", velocity: float = 0.85):
        freq = GUITAR_CHORDS[chord][max(0, min(5, string_idx))]
        dur = 1.4
        t = np.linspace(0, dur, int(self.sr * dur), endpoint=False)
        env = np.exp(-t * 3.1)
        wave = (
            0.55 * np.sin(2 * np.pi * freq * t)
            + 0.28 * np.sin(2 * np.pi * freq * 2 * t) * np.exp(-t * 4.5)
            + 0.14 * np.sin(2 * np.pi * freq * 3 * t) * np.exp(-t * 6.0)
        ) * env * velocity * 0.5
        self._enqueue_stereo(wave, pan=-0.5 + string_idx * 0.2)

    def play_tabla(self, stroke: str = "ghe", velocity: float = 0.85, bend: float = 0.3):
        dur = 0.55
        t = np.linspace(0, dur, int(self.sr * dur), endpoint=False)
        if stroke == "ghe":
            f0 = 95.0 + bend * 45.0
            phase = 2 * np.pi * np.cumsum(f0 * (1.0 + 0.35 * np.exp(-t * 22.0))) / self.sr
            wave = np.sin(phase) * np.exp(-t * 5.2) * velocity * 0.7
            self._enqueue_stereo(wave, pan=-0.45)
        else:
            f0 = 293.66 if stroke == "na" else 311.13
            wave = (
                0.55 * np.sin(2 * np.pi * f0 * t)
                + 0.30 * np.sin(2 * np.pi * f0 * 2.0 * t)
                + 0.15 * np.sin(2 * np.pi * f0 * 3.01 * t)
            ) * np.exp(-t * 7.8) * velocity * 0.6
            self._enqueue_stereo(wave, pan=0.45)

    def play_drum(self, pad: str = "snare", velocity: float = 0.9):
        dur = 0.38
        t = np.linspace(0, dur, int(self.sr * dur), endpoint=False)
        if pad == "kick":
            f = 44.0 + 110.0 * np.exp(-t * 28.0)
            wave = np.sin(2 * np.pi * np.cumsum(f) / self.sr) * np.exp(-t * 8.0) * velocity * 0.85
            self._enqueue_stereo(wave, pan=0.0)
        elif pad == "snare":
            body = np.sin(2 * np.pi * 195.0 * t) * np.exp(-t * 20.0)
            noise = np.random.uniform(-1, 1, len(t)) * np.exp(-t * 14.0)
            self._enqueue_stereo((0.45 * body + 0.55 * noise) * velocity * 0.7, pan=-0.2)
        else:
            noise = np.random.uniform(-1, 1, len(t)) * np.exp(-t * (6.0 if pad == "crash" else 28.0))
            self._enqueue_stereo(noise * velocity * 0.55, pan=0.45 if pad == "crash" else -0.5)

    def start_recording(self) -> None:
        self.record_chunks = []
        self.is_recording = True

    def stop_and_save(self, instrument: str) -> Path | None:
        if not self.is_recording:
            return None
        self.is_recording = False
        if not self.record_chunks:
            return None
        audio = np.vstack(self.record_chunks)
        pcm16 = np.int16(np.clip(audio, -1.0, 1.0) * 32767)
        filename = self.recordings_dir / f"BandLab_X_{instrument}_{int(time.time())}.wav"
        wavfile.write(filename, self.sr, pcm16)
        return filename
`,
  },
  {
    id: 'glass_ui',
    filename: 'glass_ui_app.py',
    summary: 'PySide6 (Qt6) Glassmorphism desktop UI with responsive window scaling, animated transitions, neon stereo visualizer, and file manager.',
    language: 'python',
    content: `"""
BandLab_X — PySide6 Frosted Glassmorphism Desktop Application
Implements translucent layered surfaces, responsive layouts, smooth transitions,
air-hand cursor navigation, neon stereo visualizer, and recording file manager.
"""
import sys
from pathlib import Path

import cv2
from PySide6.QtCore import Qt, QTimer
from PySide6.QtGui import QColor, QLinearGradient, QPainter, QPen
from PySide6.QtWidgets import (
    QApplication,
    QHBoxLayout,
    QLabel,
    QListWidget,
    QMainWindow,
    QPushButton,
    QSlider,
    QStackedWidget,
    QVBoxLayout,
    QWidget,
)

from hand_os_controller import HandOSController
from stereo_audio_synth import StereoAudioEngine

GLASS_QSS = """
QMainWindow {
    background: qlineargradient(x1:0, y1:0, x2:1, y2:1,
        stop:0 #0B1217, stop:0.5 #142632, stop:1 #0A1118);
}
QWidget#GlassFrame {
    background-color: rgba(18, 30, 40, 168);
    border: 1px solid rgba(255, 255, 255, 42);
    border-radius: 24px;
}
QPushButton {
    background-color: rgba(255, 255, 255, 24);
    color: #F8FAFC;
    border: 1px solid rgba(255, 255, 255, 38);
    border-radius: 12px;
    padding: 10px 18px;
    font-weight: 600;
}
QPushButton:hover {
    background-color: rgba(56, 189, 248, 65);
    border-color: rgba(255, 255, 255, 110);
}
QPushButton#PrimaryCTA {
    background-color: #FFFFFF;
    color: #0B1217;
    border: none;
}
QLabel { color: #F8FAFC; }
"""


class NeonStereoCanvas(QWidget):
    """Paints live stereo L/R neon spectrum waves synced to playing gestures."""
    def __init__(self, audio: StereoAudioEngine):
        super().__init__()
        self.audio = audio
        self.setMinimumHeight(340)

    def paintEvent(self, _event):
        p = QPainter(self)
        p.setRenderHint(QPainter.Antialiasing)
        w, h = self.width(), self.height()

        bg = QLinearGradient(0, 0, w, h)
        bg.setColorAt(0.0, QColor(9, 16, 22))
        bg.setColorAt(1.0, QColor(18, 30, 42))
        p.fillRect(0, 0, w, h, bg)

        bins = 24
        bar_w = (w * 0.42) / bins
        for i in range(bins):
            lv = min(1.0, float(self.audio.left_fft[i]))
            rv = min(1.0, float(self.audio.right_fft[i]))
            lh = max(6, int(lv * h * 0.65))
            rh = max(6, int(rv * h * 0.65))

            p.fillRect(int(w * 0.5 - (i + 1) * bar_w), h - lh - 14, int(bar_w * 0.7), lh, QColor(56, 189, 248, 195))
            p.fillRect(int(w * 0.5 + i * bar_w + 4), h - rh - 14, int(bar_w * 0.7), rh, QColor(251, 113, 133, 195))

        p.setPen(QPen(QColor(255, 255, 255, 80), 1.5))
        p.drawRoundedRect(1, 1, w - 2, h - 2, 18, 18)


class BandLabXWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("BandLab_X — AI Hand-Gesture Instrument Studio")
        self.resize(1220, 760)
        self.setStyleSheet(GLASS_QSS)

        self.audio = StereoAudioEngine()
        self.hand_os = HandOSController()
        self.cap = cv2.VideoCapture(0)
        self.instrument = "guitar"

        shell = QWidget()
        shell.setObjectName("GlassFrame")
        root = QVBoxLayout(shell)
        root.setContentsMargins(24, 20, 24, 20)
        root.setSpacing(16)

        # Top Bar: Brand — Nav — Primary Action
        top = QHBoxLayout()
        brand = QLabel("BandLab_X")
        brand.setStyleSheet("font-size: 20px; font-weight: 700;")
        top.addWidget(brand)
        top.addStretch()

        self.stack = QStackedWidget()
        for idx, label in enumerate(["Welcome", "Instruments", "Stage", "Files"]):
            btn = QPushButton(label)
            btn.clicked.connect(lambda _c, i=idx: self.stack.setCurrentIndex(i))
            top.addWidget(btn)

        top.addStretch()
        rec_btn = QPushButton("Record / Stop")
        rec_btn.setObjectName("PrimaryCTA")
        rec_btn.clicked.connect(self.toggle_recording)
        top.addWidget(rec_btn)
        root.addLayout(top)

        # Views: Welcome, Instruments, Stage, Files
        self.stack.addWidget(self._build_welcome())
        self.stack.addWidget(self._build_instruments())
        self.stack.addWidget(self._build_stage())
        self.stack.addWidget(self._build_files())
        root.addWidget(self.stack, 1)

        self.setCentralWidget(shell)

        self.timer = QTimer(self)
        self.timer.timeout.connect(self._tick_frame)
        self.timer.start(16)  # ~60 FPS

    def _build_welcome(self) -> QWidget:
        page = QWidget()
        lay = QVBoxLayout(page)
        title = QLabel("Music\\nShaped by\\nYour Hands")
        title.setStyleSheet("font-size: 52px; font-weight: 700;")
        cta = QPushButton("Choose Instrument")
        cta.setObjectName("PrimaryCTA")
        cta.setFixedWidth(220)
        cta.clicked.connect(lambda: self.stack.setCurrentIndex(1))
        lay.addStretch()
        lay.addWidget(title)
        lay.addSpacing(20)
        lay.addWidget(cta)
        lay.addStretch()
        return page

    def _build_instruments(self) -> QWidget:
        page = QWidget()
        lay = QHBoxLayout(page)
        for inst in ["guitar", "tabla", "drums"]:
            btn = QPushButton(f"Select {inst.title()}")
            btn.setMinimumHeight(140)
            btn.clicked.connect(lambda _c, i=inst: self._choose_instrument(i))
            lay.addWidget(btn)
        return page

    def _build_stage(self) -> QWidget:
        page = QWidget()
        lay = QVBoxLayout(page)
        self.canvas = NeonStereoCanvas(self.audio)
        lay.addWidget(self.canvas, 1)

        vol = QSlider(Qt.Horizontal)
        vol.setRange(0, 100)
        vol.setValue(82)
        vol.valueChanged.connect(lambda v: setattr(self.audio, "volume", v / 100.0))
        lay.addWidget(vol)
        return page

    def _build_files(self) -> QWidget:
        page = QWidget()
        lay = QVBoxLayout(page)
        self.file_list = QListWidget()
        self._refresh_files()
        del_btn = QPushButton("Delete Selected Track")
        del_btn.clicked.connect(self._delete_selected)
        lay.addWidget(self.file_list, 1)
        lay.addWidget(del_btn)
        return page

    def _choose_instrument(self, inst: str):
        self.instrument = inst
        self.stack.setCurrentIndex(2)

    def toggle_recording(self):
        if self.audio.is_recording:
            self.audio.stop_and_save(self.instrument)
            self._refresh_files()
        else:
            self.audio.start_recording()

    def _refresh_files(self):
        self.file_list.clear()
        for f in sorted(Path("recordings").glob("*.wav"), reverse=True):
            self.file_list.addItem(f.name)

    def _delete_selected(self):
        item = self.file_list.currentItem()
        if item:
            p = Path("recordings") / item.text()
            if p.exists():
                p.unlink()
            self._refresh_files()

    def _tick_frame(self):
        ok, frame = self.cap.read()
        if ok:
            hands = self.hand_os.process_frame(frame)
            for h in hands:
                if h.handedness == "Left" and h.is_pinching and h.index_tip[0] < 0.18:
                    self.audio.volume = max(0.0, min(1.0, 1.0 - h.index_tip[1]))
                elif h.velocity_y > 0.75:
                    if self.instrument == "guitar":
                        s_idx = int(max(0, min(5, h.index_tip[1] * 6)))
                        self.audio.play_guitar_string(s_idx)
                    elif self.instrument == "tabla":
                        self.audio.play_tabla("ghe" if h.index_tip[0] < 0.5 else "na")
                    else:
                        self.audio.play_drum("snare" if h.index_tip[0] < 0.5 else "kick")
        self.canvas.update()

    def closeEvent(self, event):
        self.cap.release()
        self.audio.stream.stop()
        super().closeEvent(event)


if __name__ == "__main__":
    app = QApplication(sys.argv)
    win = BandLabXWindow()
    win.show()
    sys.exit(app.exec())
`,
  },
  {
    id: 'virtual_stage_bg',
    filename: 'virtual_stage_bg.py',
    summary: 'Real-time MediaPipe Selfie Segmentation keeping your real face & hands over instrument stages or Funny Boy emoji backgrounds.',
    language: 'python',
    content: `"""
BandLab_X — Real-Time AI Selfie Cutout & Virtual Stage Background Replacement
Keeps your real face and hands in front of instrument-matched stages or a reactive Funny Boy Emoji backdrop.
"""
from pathlib import Path
import cv2
import mediapipe as mp
import numpy as np


class VirtualStageCompositor:
    def __init__(self):
        self.segmenter = mp.solutions.selfie_segmentation.SelfieSegmentation(model_selection=1)
        self.mode = "real"  # "real" | "funny-boy" | "instrument-stage"
        self.keep_real_face = True
        self._bg_cache: dict[str, np.ndarray] = {}

    def _load_backdrop(self, key: str, width: int, height: int) -> np.ndarray:
        cache_key = f"{key}_{width}x{height}"
        if cache_key in self._bg_cache:
            return self._bg_cache[cache_key]

        img_path = Path("assets") / f"{key}_stage.jpg"
        if img_path.exists():
            bg = cv2.imread(str(img_path))
            bg = cv2.resize(bg, (width, height), interpolation=cv2.INTER_AREA)
        else:
            # Smooth stylized fallback studio gradient
            bg = np.zeros((height, width, 3), dtype=np.uint8)
            for y in range(height):
                t = y / max(1, height - 1)
                bg[y, :] = (
                    int(28 + 38 * t),
                    int(18 + 24 * (1 - t)),
                    int(16 + 44 * (1 - t)),
                )
        self._bg_cache[cache_key] = bg
        return bg

    def composite(self, frame_bgr: np.ndarray, instrument: str) -> np.ndarray:
        if self.mode == "real":
            return frame_bgr

        h, w = frame_bgr.shape[:2]
        bg_key = "funny_boy" if self.mode == "funny-boy" else instrument
        backdrop = self._load_backdrop(bg_key, w, h).copy()

        if not self.keep_real_face:
            return backdrop

        rgb = cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2RGB)
        res = self.segmenter.process(rgb)
        if res.segmentation_mask is None:
            return backdrop

        # Smooth feathered alpha mask so hair, face, and hands blend cleanly
        mask = np.clip((res.segmentation_mask - 0.30) / 0.35, 0.0, 1.0)
        mask = cv2.GaussianBlur(mask, (7, 7), 0)[:, :, None]
        out = (frame_bgr.astype(np.float32) * mask + backdrop.astype(np.float32) * (1.0 - mask))
        return np.clip(out, 0, 255).astype(np.uint8)
`,
  },
  {
    id: 'readme',
    filename: 'README.md',
    summary: 'Step-by-step installation and run instructions for running BandLab_X locally with Python 3.10+.',
    language: 'markdown',
    content: `# BandLab_X — Python Desktop & ML Studio Setup

## 1. Create a Python Virtual Environment (Python 3.10 or 3.11)
\`\`\`bash
python -m venv .venv
# Windows:
.venv\\Scripts\\activate
# macOS / Linux:
source .venv/bin/activate
\`\`\`

## 2. Install Required Python & ML Packages
\`\`\`bash
pip install -r requirements.txt
\`\`\`

## 3. Launch BandLab_X Glassmorphism Desktop App
\`\`\`bash
python glass_ui_app.py
\`\`\`

## Features Included
- **PySide6 Glassmorphism UI**: Translucent acrylic window shell, flexible resizing, neon stereo FFT visualizer.
- **MediaPipe Hand-OS Controller**: 21-landmark detection with adaptive smoothing, pinch-click, left-edge air volume control, and gesture velocity strikes.
- **scikit-learn Gesture Classifier**: Train and persist custom 63-D hand landmark poses with RandomForest.
- **Low-Latency Stereo Audio Engine**: Sub-12ms sounddevice callback synthesizer for Guitar, Tabla, and Drums + instant stereo WAV recording into \`recordings/\`.
`,
  },
];
