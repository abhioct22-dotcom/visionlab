export function SafetyText() {
  return (
    <div className="prose">
      <p>
        <strong>VisionLab is not medical care.</strong> The exercises are experimental and inspired by published research
        on perceptual learning in adults with amblyopia. That research is still developing, results vary between people,
        and these exercises have <strong>not</strong> been clinically validated in this app. No improvement in vision is
        promised.
      </p>
      <p>
        <strong>Two kinds of use.</strong> The standard exercises are general visual practice with both eyes open and your
        usual glasses or lenses. The eye-specific modes (one-eye training, dichoptic games, binocular integration) are for
        use in the way agreed with your eye doctor. VisionLab does not prescribe patching, contrast ratios, or a treatment
        dose: you enter the values you and your doctor agreed, and the app keeps to them.
      </p>
      <p>
        <strong>Not an eye test.</strong> Your phone screen is not calibrated for brightness, contrast, size or viewing
        distance. Scores, levels and symbol sizes describe how you did in the app on this phone. They are{' '}
        <strong>not</strong> a measurement of visual acuity and must not be read as Snellen, logMAR or any clinical value.
        Only clinic measurements should be entered in the Clinical records section.
      </p>
      <p>
        <strong>Stop if:</strong> you get double vision, eye pain, a headache that is getting worse, or any new or unusual
        change in your vision. Seek urgent care for sudden vision loss, flashes, a curtain over your vision, or severe pain.
      </p>
    </div>
  );
}

export function About({ onBack }: { onBack: () => void }) {
  return (
    <div className="screen">
      <button className="btn btn-ghost" onClick={onBack}>
        ← Back
      </button>
      <div className="card">
        <h2>Safety and about</h2>
        <SafetyText />
        <h3>Eye-specific modes</h3>
        <p>
          <strong>One-eye training</strong> runs the standard exercises while the stronger eye is covered, and records the
          results for the trained eye separately.
        </p>
        <p>
          <strong>Dichoptic games and binocular integration</strong> need red-cyan glasses. A phone screen can only show
          each eye something different through optical separation like this. Placing images on different sides of the
          screen would not work. Before every session, a glasses check confirms that each eye sees only its own image
          (no leakage). Contrasts are uncalibrated and nominal. Stereoscopic headsets are not supported in this version.
        </p>
        <h3>How the exercises adapt</h3>
        <p>
          Each exercise starts with large, high-contrast stimuli. After three correct answers in a row it gets one step
          harder; after any wrong answer, or when you tap "Can't see clearly", it gets one step easier. You can make it
          easier or pause at any time. Each new session starts two steps below where you left off as a warm-up.
        </p>
        <h3>Your data</h3>
        <p>
          Your data is stored on this device. If you sign in with Google under Settings → Cloud backup, a copy is also kept
          in your own private cloud backup that only your account can read. Nothing is sent anywhere else, and there is no
          tracking. Use Records → Export to share a CSV with your eye clinician.
        </p>
      </div>
    </div>
  );
}
