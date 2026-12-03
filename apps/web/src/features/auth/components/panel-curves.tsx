/** Decorative sweeping curves behind the sign-in card. Purely visual. */
export function PanelCurves({ className }: { className?: string }) {
    return (
        <svg
            className={className}
            viewBox="0 0 600 1000"
            preserveAspectRatio="none"
            fill="none"
            aria-hidden
            focusable="false"
        >
            <path
                d="M260 0 C 340 120, 470 170, 600 150 L 600 0 Z"
                fill="currentColor"
                opacity="0.55"
            />
            <path d="M300 0 C 380 140, 500 190, 600 175" stroke="currentColor" strokeWidth="2" />
            <path
                d="M600 760 C 500 800, 420 900, 380 1000 L 600 1000 Z"
                fill="currentColor"
                opacity="0.5"
            />
            <path d="M600 720 C 480 770, 390 880, 340 1000" stroke="currentColor" strokeWidth="2" />
        </svg>
    );
}
