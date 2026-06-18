import { expect } from "@open-wc/testing";
import { html, render } from "lit";
import { renderBlocks } from "../src/block-renderer.js";
import type { ElementInfo } from "../src/dom-measurement.js";

function renderToContainer(
	blocks: ElementInfo[],
	opts: Parameters<typeof renderBlocks>[1],
): HTMLElement {
	const container = document.createElement("div");
	render(html`${renderBlocks(blocks, opts)}`, container);
	return container;
}

describe("block-renderer", () => {
	const defaultOpts = {
		fallbackRadius: 4,
		backgroundColor: "rgba(128,128,128,0.2)",
		stagger: 0,
		debug: false,
	};

	describe("renderBlocks", () => {
		it("returns empty array for empty input", () => {
			const result = renderBlocks([], defaultOpts);
			expect(result).to.have.length(0);
		});

		it("renders a shimmer-block for a non-container element", () => {
			const blocks: ElementInfo[] = [{ x: 10, y: 20, width: 100, height: 16, borderRadius: "" }];
			const container = renderToContainer(blocks, defaultOpts);
			const rendered = container.querySelectorAll(".shimmer-block");
			expect(rendered.length).to.equal(1);
		});

		it("positions blocks using left/top/width/height styles", () => {
			const blocks: ElementInfo[] = [{ x: 15, y: 25, width: 120, height: 18, borderRadius: "4px" }];
			const container = renderToContainer(blocks, defaultOpts);
			const el = container.querySelector(".shimmer-block") as HTMLElement;
			expect(el.style.left).to.equal("15px");
			expect(el.style.top).to.equal("25px");
			expect(el.style.width).to.equal("120px");
			expect(el.style.height).to.equal("18px");
			expect(el.style.borderRadius).to.equal("4px");
		});

		it("uses fallbackRadius when borderRadius is empty", () => {
			const blocks: ElementInfo[] = [{ x: 0, y: 0, width: 100, height: 16, borderRadius: "" }];
			const container = renderToContainer(blocks, { ...defaultOpts, fallbackRadius: 8 });
			const el = container.querySelector(".shimmer-block") as HTMLElement;
			expect(el.style.borderRadius).to.equal("8px");
		});

		it("sets background using CSS variable with fallback", () => {
			const blocks: ElementInfo[] = [{ x: 0, y: 0, width: 100, height: 16, borderRadius: "" }];
			const container = renderToContainer(blocks, {
				...defaultOpts,
				backgroundColor: "rgba(200,200,200,0.3)",
			});
			const el = container.querySelector(".shimmer-block") as HTMLElement;
			expect(el.style.background).to.include("--shimmer-bg");
		});

		it("does not set animation-delay when stagger is 0", () => {
			const blocks: ElementInfo[] = [
				{ x: 0, y: 0, width: 100, height: 16, borderRadius: "" },
				{ x: 0, y: 20, width: 100, height: 16, borderRadius: "" },
			];
			const container = renderToContainer(blocks, defaultOpts);
			const els = container.querySelectorAll(".shimmer-block");
			for (const el of els) {
				expect((el as HTMLElement).style.animationDelay).to.equal("");
			}
		});

		it("sets animation-delay on each block when stagger > 0", () => {
			const blocks: ElementInfo[] = [
				{ x: 0, y: 0, width: 100, height: 16, borderRadius: "" },
				{ x: 0, y: 20, width: 100, height: 16, borderRadius: "" },
				{ x: 0, y: 40, width: 100, height: 16, borderRadius: "" },
			];
			const container = renderToContainer(blocks, { ...defaultOpts, stagger: 0.1 });
			const els = container.querySelectorAll(".shimmer-block");
			expect((els[0] as HTMLElement).style.animationDelay).to.equal("0s");
			expect((els[1] as HTMLElement).style.animationDelay).to.equal("0.1s");
			expect((els[2] as HTMLElement).style.animationDelay).to.equal("0.2s");
		});

		it("renders a container block for isContainer elements", () => {
			const blocks: ElementInfo[] = [
				{
					x: 0,
					y: 0,
					width: 200,
					height: 100,
					borderRadius: "8px",
					isContainer: true,
					containerBg: "rgb(26,27,38)",
					containerBorder: "1px solid rgb(41,46,66)",
					containerShadow: "0 2px 4px rgba(0,0,0,0.2)",
				},
			];
			const container = renderToContainer(blocks, defaultOpts);
			const el = container.querySelector(".shimmer-container-block") as HTMLElement;
			expect(el).to.not.be.null;
			expect(el.style.background).to.equal("rgb(26, 27, 38)");
			expect(el.style.border).to.include("1px");
			expect(el.style.boxShadow).to.not.equal("");
		});

		it("omits container styles when not provided", () => {
			const blocks: ElementInfo[] = [
				{
					x: 0,
					y: 0,
					width: 200,
					height: 100,
					borderRadius: "",
					isContainer: true,
				},
			];
			const container = renderToContainer(blocks, defaultOpts);
			const el = container.querySelector(".shimmer-container-block") as HTMLElement;
			expect(el).to.not.be.null;
			expect(el.style.background).to.equal("");
			expect(el.style.border).to.equal("");
			expect(el.style.boxShadow).to.equal("");
		});

		it("does not render debug labels when debug is false", () => {
			const blocks: ElementInfo[] = [{ x: 0, y: 0, width: 100, height: 16, borderRadius: "" }];
			const container = renderToContainer(blocks, defaultOpts);
			const labels = container.querySelectorAll(".debug-label");
			expect(labels.length).to.equal(0);
		});

		it("renders debug labels on shimmer blocks when debug is true", () => {
			const blocks: ElementInfo[] = [
				{ x: 0, y: 0, width: 100, height: 16, borderRadius: "" },
				{ x: 0, y: 20, width: 100, height: 16, borderRadius: "" },
			];
			const container = renderToContainer(blocks, { ...defaultOpts, debug: true });
			const labels = container.querySelectorAll(".debug-label");
			expect(labels.length).to.equal(2);
			expect(labels[0].textContent).to.equal("0");
			expect(labels[1].textContent).to.equal("1");
		});

		it("renders debug labels on container blocks with data-kind=container", () => {
			const blocks: ElementInfo[] = [
				{
					x: 0,
					y: 0,
					width: 200,
					height: 100,
					borderRadius: "",
					isContainer: true,
					containerBg: "#333",
				},
			];
			const container = renderToContainer(blocks, { ...defaultOpts, debug: true });
			const label = container.querySelector(".debug-label") as HTMLElement;
			expect(label).to.not.be.null;
			expect(label.getAttribute("data-kind")).to.equal("container");
			expect(label.textContent).to.include("C0");
		});

		it("renders multiple blocks of mixed types", () => {
			const blocks: ElementInfo[] = [
				{
					x: 0,
					y: 0,
					width: 200,
					height: 100,
					borderRadius: "8px",
					isContainer: true,
					containerBg: "#333",
				},
				{ x: 10, y: 10, width: 100, height: 16, borderRadius: "" },
				{ x: 10, y: 30, width: 120, height: 16, borderRadius: "" },
			];
			const container = renderToContainer(blocks, defaultOpts);
			expect(container.querySelectorAll(".shimmer-container-block").length).to.equal(1);
			expect(container.querySelectorAll(".shimmer-block").length).to.equal(2);
		});
	});
});
