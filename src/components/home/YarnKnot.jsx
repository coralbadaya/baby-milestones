/** The ball of yarn the thread ends in. */
function YarnKnot() {
  return (
    <span className="td-knot" data-trail-end aria-hidden="true">
      <svg viewBox="0 0 48 48">
        <circle cx="24" cy="24" r="20" fill="#FF6F4F" />
        <path
          d="M8 18c8 2 20 2 32-2M5 27c10 4 27 3 38-3M12 39c8-2 18-9 24-21M20 5c-6 8-8 22-4 38"
          fill="none"
          stroke="#FFB8A6"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

export default YarnKnot;
