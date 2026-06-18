/**
 * Shared DOM utilities used by the measurement engine, content-visibility
 * controller, and other modules that walk or inspect the slotted DOM tree.
 */

/** Strip the meaningless `"0px"` border-radius so block renderers can apply a fallback. */
export function normalizeBorderRadius(radius: string): string {
	return radius === "0px" ? "" : radius;
}

/** Compute an element's position relative to a parent rect. */
export function relativePosition(rect: DOMRect, parentRect: DOMRect): { x: number; y: number } {
	return {
		x: rect.left - parentRect.left,
		y: rect.top - parentRect.top,
	};
}

/**
 * Generic depth-first DOM tree walker that optionally pierces open shadow roots.
 *
 * @param roots     - Top-level elements to start walking from.
 * @param visitor   - Called for every element. Return `true` to skip the subtree.
 * @param pierceShadow - When true, descend into open shadow roots.
 */
export function walkDOMTree(
	roots: Element[],
	visitor: (el: Element) => boolean | undefined,
	pierceShadow = false,
): void {
	const walk = (el: Element): void => {
		if (visitor(el) === true) return;
		if (pierceShadow && el.shadowRoot) {
			for (const child of el.shadowRoot.children) walk(child);
		}
		for (const child of el.children) walk(child);
	};
	for (const root of roots) walk(root);
}
