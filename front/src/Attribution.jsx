/** Original Last Train authorship notice, shown in the interface. */
export const COPYRIGHT_NOTICE = '(c) 2026 Suren Ayvazyan (count-rzy)'

export default function Attribution({ className = '' }) {
  return <small className={`copyright-notice ${className}`.trim()}>{COPYRIGHT_NOTICE}</small>
}
