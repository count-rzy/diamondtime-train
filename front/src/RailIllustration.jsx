// Small, local two-tone woodcuts for the printed pages.
export default function RailIllustration({ kind }) {
  return (
    <svg
      className="rail-print"
      aria-hidden="true"
      viewBox="0 0 80 44"
      fill="currentColor"
      shapeRendering="crispEdges"
    >
      <path opacity=".28" d="M4 39h72v2H4zM10 42h58v1H10z" />
      {kind === 'diary' ? (
        <>
          <path d="M13 6h19v2h6v2h4V8h6V6h19v4h5v29H46v2H34v-2H8V10h5z" />
          <path fill="#ffedc6" d="M15 8h16v2h5v2h2v24h-4v-2H15zm50 0H49v2h-5v2h-2v24h4v-2h19z" />
          <path
            opacity=".55"
            d="M18 15h14v2H18zm0 6h15v2H18zm0 6h10v2H18zm29-12h14v2H47zm0 6h14v2H47zm0 6h8v2h-8z"
          />
          <path fill="#913d2b" d="M53 7h6v14h-2v-2h-2v2h-2z" />
        </>
      ) : kind === 'time' ? (
        <>
          <path d="M34 1h12v4h-3v3h6v2h4v4h3v5h2v10h-3v5h-4v3h-6v2H33v-2h-6v-4h-4v-5h-2V18h2v-5h4v-3h4V8h6V5h-3zM5 18h13v3H5zm5 6h8v3h-8zm51-6h14v3H61zm0 6h9v3h-9z" />
          <path fill="#ffe6af" d="M32 12h14v2h4v4h3v10h-3v4h-4v3H33v-3h-5v-4h-2V18h3v-4h3z" />
          <path fill="#963524" d="M38 14h3v8h7v3H38z" />
        </>
      ) : kind === 'profile' ? (
        <>
          <path d="M29 13h22v12h-3v4h-4v3h10v2h5v2h4v4H17v-4h4v-2h5v-2h10v-3h-4v-4h-3zM25 6h6V4h18v2h6v6h-4v2H29v-2h-4z" />
          <path
            fill="#e8b56f"
            d="M30 10h20v2H30zm8-4h4v3h-4zm-5 13h14v6h-3v3h-8v-3h-3zm1 13h12v2h-3v3h-6v-3h-3z"
          />
          <path d="M35 20h2v2h-2zm8 0h2v2h-2z" />
        </>
      ) : (
        <>
          <path d="M5 9h27v3h-3v12h5V15h18v-4h-2V7h11v4h-2v5h5v4h4v7h-3v3h5v3h4v3H61v-5H8v-4h2V12H5zM13 31h10v6H13zm16 0h10v6H29zm16 0h10v6H45z" />
          <path
            fill="#ffdea1"
            d="M14 14h10v9H14zm22 6h23v2H36zm28 2h3v3h-3zM16 33h4v2h-4zm16 0h4v2h-4zm16 0h4v2h-4z"
          />
          <path fill="#963524" d="M7 26h56v3H7z" />
          <path opacity=".65" d="M43 2h11v3H43zm-9 1h6v2h-6zM23 0h9v2h-9z" />
        </>
      )}
    </svg>
  )
}
