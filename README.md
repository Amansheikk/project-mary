# Living ASCII Portrait — "Ruksana"

A premium, interactive digital-art installation reconstructing the portrait photograph entirely out of thousands of animated ASCII characters rendered on HTML5 Canvas against a pure black digital void.

---

## Key Features & New Upgrades

### 1. Handwritten Signature Style: "Ruksana"
- **Signature Typography**: "Ruksana" is rendered at the top center of the website in an elegant handwritten script style inspired by *Rustic Roadway* / *Alex Brush* / *Great Vibes*.
- **Subtle Understated Subtitle**: Features a delicate tapered swash hairline and the subtitle `DIGITAL SOUL // LIVING ASCII` formatted with generous monospace letter-spacing (`0.35em`).
- **Optimal Framing**: Configured with dedicated vertical clearance so the signature floats gracefully in the dark void above her head without touching or overlapping her hair.

### 2. Strictly Protected Face (100% Frozen Facial Stability)
- **Zero Facial Drift**: Forehead, eyebrows, eyes, pupils, eyelids, nose, cheeks, mouth, chin, and jawline are enclosed in a normalized polygon mask.
- **Immune to Interaction**: The entire facial region is strictly locked. It never moves, never disperses, never waves, and never undergoes random character replacement. Her face remains static, clear, beautiful, and recognizable at all times.

### 3. Selective Body-Part Animation & Controlled Interaction
Instead of aggressive or uniform particle movement, the portrait is partitioned into distinct interactive body regions:
- **Hair Region**: A gentle, natural breeze-like wave motion (`sin(time * 0.0016 + ...)`) with subtle localized dispersion when the cursor approaches (max 3.8 CSS pixels).
- **Chest & Shoulder Region**: Elegant, understated rhythmic breathing expansion (`sin(time * 0.0013)`) with gentle cursor displacement (max 2.8 CSS pixels).
- **Hand Region**: Subtle resting micro-float motion with delicate cursor reaction (max 3.2 CSS pixels).
- **Spring-Damper Physics**: Displaced particles smoothly glide back to their original positions via elastic spring-damper physics (`returnSpring: 0.12`, `damping: 0.82`) with **zero permanent distortion**.

### 4. Complete Removal of Eye-Tracking
- All gaze tracking, pupil steering, and ocular manipulation have been completely removed.
- Her eyes remain in their authentic, natural photographic position.
- All GAZE ENGINE status indicators and visible instructions have been removed and replaced with clean exhibition telemetry (`[ MASKING: REGION ISOLATED ]` · `[ FACE: PROTECTED · 60FPS ]`).

### 5. Ambient Digital Atmosphere
- **Ambient Particles**: Tiny floating ASCII characters (`.`, `:`, `*`, `+`, `/`, `0`, `1`, `·`) drifting slowly with subtle opacity variations outside the portrait.
- **Peripheral Code Rain**: Subtle, muted monochrome matrix streams trickling down the far outer edges of widescreen displays.
- **Cinematic Vignette**: Soft edge darkening that keeps visual focus on Ruksana.

---

## File Structure

```
C:\she\
├── index.html          # Clean entry point with Google Fonts signature links & signature overlay
├── style.css           # Full-screen styles & cursive signature typography
├── styles.css          # Alternate stylesheet
├── portrait-data.js    # Embedded Base64 image, normalized region masks & physics configuration
├── wallpaper.js        # High-performance 60fps canvas engine with selective region masking
├── portrait.jpg        # Source portrait photograph in root
├── original.jpg        # Original source photograph in root
└── README.md           # Project documentation
```

---

## How to View

1. **Via Browser (Zero Setup)**:
   Double-click `index.html` or open in any browser:
   ```
   file:///C:/she/index.html
   ```

2. **Via Local Server**:
   ```
   http://127.0.0.1:5500/index.html
   ```

3. **Interactive Experience**:
   - **Move Cursor Near Hair, Hand, or Chest**: Nearby particles gently separate by 3–4 CSS pixels and smoothly return to their exact origin.
   - **Move Cursor Over Face**: The face remains completely still, solid, and protected.
   - **Spacebar / Click**: Re-triggers the organic staggered ASCII reveal wave.
