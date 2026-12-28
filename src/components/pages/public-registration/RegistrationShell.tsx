import type { ReactNode } from "react";

const registrationSketch = (
	<svg
		aria-hidden="true"
		className="registration-sketch"
		viewBox="0 0 480 260"
		fill="none"
		stroke="currentColor"
		strokeLinecap="round"
		strokeLinejoin="round"
	>
		{Array.from({ length: 14 }, (_, i) => {
			const offset = i * 11;
			return (
				<path
					key={offset}
					opacity=".45"
					transform={`translate(${offset} ${-offset * 0.45})`}
					d="M38 -18 C 75 55, 170 19, 238 54 S 286 139, 362 146 S 452 151, 500 241"
				/>
			);
		})}
		<g strokeWidth="1.7">
			<path
				strokeDasharray="4 6"
				d="M80 92 C 141 60, 206 143, 160 152 C 124 159, 145 91, 232 119 Q 276 135, 311 107"
			/>
			<path d="M307 101 L352 81 L333 124 L326 107 Z M326 107 L350 83 M326 107 L321 119 L330 115" />
			<path d="M108 45v12m-6-6h12m253 119v14m-7-7h14M216 175v7m-3.5-3.5h7" />
		</g>
	</svg>
);

export function RegistrationShell({ children }: { children: ReactNode }) {
	return (
		<main className="registration-theme relative isolate min-h-dvh bg-background text-foreground">
			{registrationSketch}
			{children}
		</main>
	);
}
