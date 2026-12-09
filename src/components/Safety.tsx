export const SAFETY_VERSION = 1;

export function StopWarning() {
  return (
    <div className="warn-box" role="note">
      <strong>Stop straight away</strong> if you notice double vision, eye pain, headache that is getting worse,
      or any new change in your vision. Rest, and contact your eye clinician. If a change is sudden or severe,
      seek urgent medical care.
    </div>
  );
}

export function NotMedicalNote() {
  return (
    <p className="fine-print">
      Experimental exercises, not a medical device or clinically validated therapy. Results reflect practice on
      this phone and are not a measurement of visual acuity.
    </p>
  );
}

export function RedFlagScreen({ onDone }: { onDone: () => void }) {
  return (
    <div className="screen center-screen">
      <div className="card danger-card">
        <h2>Please stop for today</h2>
        <p>
          You reported double vision, pain or a new visual change. VisionLab will not start another session today
          unless you choose to override this.
        </p>
        <ul>
          <li>Rest your eyes and look away from screens.</li>
          <li>Contact your optometrist or ophthalmologist and describe what you noticed.</li>
          <li>
            If the change was <strong>sudden</strong>, you have <strong>severe pain</strong>, loss of vision, flashes,
            a curtain over your vision, or new double vision that does not go away, seek <strong>urgent</strong>{' '}
            medical care (emergency department or emergency eye service).
          </li>
        </ul>
        <button className="btn btn-primary big" onClick={onDone}>
          I understand
        </button>
      </div>
    </div>
  );
}
