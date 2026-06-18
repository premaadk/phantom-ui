import { expect, fixture, html } from "@open-wc/testing";
import {
	hideShadowRoot,
	injectLightDomStyles,
	isMaskedGraphic,
	unhideShadowRoot,
} from "../src/light-dom-styles.js";

describe("light-dom-styles", () => {
	describe("injectLightDomStyles", () => {
		afterEach(() => {
			const existing = document.getElementById("phantom-ui-loading-styles");
			if (existing) existing.remove();
		});

		it("injects a <style> element into <head>", () => {
			injectLightDomStyles();
			const style = document.getElementById("phantom-ui-loading-styles");
			expect(style).to.not.be.null;
			expect(style?.tagName).to.equal("STYLE");
		});

		it("includes rules for hiding text while loading", () => {
			injectLightDomStyles();
			const style = document.getElementById("phantom-ui-loading-styles") as HTMLStyleElement;
			expect(style.textContent).to.include("-webkit-text-fill-color: transparent");
			expect(style.textContent).to.include("pointer-events: none");
			expect(style.textContent).to.include("user-select: none");
		});

		it("includes rules for hiding media elements", () => {
			injectLightDomStyles();
			const style = document.getElementById("phantom-ui-loading-styles") as HTMLStyleElement;
			expect(style.textContent).to.include("phantom-ui[loading] img");
			expect(style.textContent).to.include("phantom-ui[loading] svg");
			expect(style.textContent).to.include("phantom-ui[loading] video");
			expect(style.textContent).to.include("opacity: 0");
		});

		it("includes rules for data-shimmer-ignore exemptions", () => {
			injectLightDomStyles();
			const style = document.getElementById("phantom-ui-loading-styles") as HTMLStyleElement;
			expect(style.textContent).to.include("data-shimmer-ignore");
			expect(style.textContent).to.include("-webkit-text-fill-color: initial");
		});

		it("includes rules for data-phantom-graphic", () => {
			injectLightDomStyles();
			const style = document.getElementById("phantom-ui-loading-styles") as HTMLStyleElement;
			expect(style.textContent).to.include("data-phantom-graphic");
		});

		it("is idempotent — does not inject twice", () => {
			injectLightDomStyles();
			injectLightDomStyles();
			const styles = document.querySelectorAll("#phantom-ui-loading-styles");
			expect(styles.length).to.equal(1);
		});
	});

	describe("isMaskedGraphic", () => {
		it("returns false for a plain element", async () => {
			const el = await fixture(html`
				<div style="width:100px;height:40px;background:#333;">Text</div>
			`);
			expect(isMaskedGraphic(el)).to.be.false;
		});

		it("returns true for an element with mask-image", async () => {
			const el = await fixture(html`
				<span
					style="display:inline-block;width:24px;height:24px;
						-webkit-mask-image:url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2224%22 height=%2224%22><rect width=%2224%22 height=%2224%22/></svg>');
						mask-image:url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2224%22 height=%2224%22><rect width=%2224%22 height=%2224%22/></svg>');
						background-color:#7aa2f7;"
				></span>
			`);
			expect(isMaskedGraphic(el)).to.be.true;
		});

		it("detects mask-image on ::before pseudo-element", async () => {
			const style = document.createElement("style");
			style.id = "test-pseudo-before";
			style.textContent = `
				.test-before-mask::before {
					content: "";
					display: block;
					width: 24px;
					height: 24px;
					background-color: #7aa2f7;
					-webkit-mask-image: url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2224%22 height=%2224%22><rect width=%2224%22 height=%2224%22/></svg>');
					mask-image: url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2224%22 height=%2224%22><rect width=%2224%22 height=%2224%22/></svg>');
				}
			`;
			document.head.appendChild(style);

			const el = await fixture(html`<i class="test-before-mask"></i>`);
			expect(isMaskedGraphic(el)).to.be.true;

			document.head.removeChild(style);
		});

		it("detects mask-image on ::after pseudo-element", async () => {
			const style = document.createElement("style");
			style.id = "test-pseudo-after";
			style.textContent = `
				.test-after-mask::after {
					content: "";
					display: block;
					width: 24px;
					height: 24px;
					background-color: #7aa2f7;
					-webkit-mask-image: url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2224%22 height=%2224%22><rect width=%2224%22 height=%2224%22/></svg>');
					mask-image: url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2224%22 height=%2224%22><rect width=%2224%22 height=%2224%22/></svg>');
				}
			`;
			document.head.appendChild(style);

			const el = await fixture(html`<i class="test-after-mask"></i>`);
			expect(isMaskedGraphic(el)).to.be.true;

			document.head.removeChild(style);
		});

		it("returns false for element without any mask", async () => {
			const el = await fixture(html`
				<span style="display:inline-block;width:24px;height:24px;background:#333;"></span>
			`);
			expect(isMaskedGraphic(el)).to.be.false;
		});
	});

	describe("hideShadowRoot / unhideShadowRoot", () => {
		it("injects a hiding style into a shadow root", () => {
			const host = document.createElement("div");
			document.body.appendChild(host);
			const root = host.attachShadow({ mode: "open" });
			root.innerHTML = "<p>Shadow content</p>";

			hideShadowRoot(root);

			const style = root.querySelector("#phantom-ui-shadow-hide") as HTMLStyleElement;
			expect(style).to.not.be.null;
			expect(style.textContent).to.include("-webkit-text-fill-color: transparent");
			expect(style.textContent).to.include("pointer-events: none");

			host.remove();
		});

		it("is idempotent — does not inject twice", () => {
			const host = document.createElement("div");
			document.body.appendChild(host);
			const root = host.attachShadow({ mode: "open" });

			hideShadowRoot(root);
			hideShadowRoot(root);

			const styles = root.querySelectorAll("#phantom-ui-shadow-hide");
			expect(styles.length).to.equal(1);

			host.remove();
		});

		it("removes the injected style on unhide", () => {
			const host = document.createElement("div");
			document.body.appendChild(host);
			const root = host.attachShadow({ mode: "open" });

			hideShadowRoot(root);
			expect(root.querySelector("#phantom-ui-shadow-hide")).to.not.be.null;

			unhideShadowRoot(root);
			expect(root.querySelector("#phantom-ui-shadow-hide")).to.be.null;

			host.remove();
		});

		it("is safe to call unhide on a root that was never hidden", () => {
			const host = document.createElement("div");
			document.body.appendChild(host);
			const root = host.attachShadow({ mode: "open" });

			unhideShadowRoot(root);
			expect(root.querySelector("#phantom-ui-shadow-hide")).to.be.null;

			host.remove();
		});

		it("includes shimmer-ignore exemptions in shadow CSS", () => {
			const host = document.createElement("div");
			document.body.appendChild(host);
			const root = host.attachShadow({ mode: "open" });

			hideShadowRoot(root);
			const style = root.querySelector("#phantom-ui-shadow-hide") as HTMLStyleElement;
			expect(style.textContent).to.include("data-shimmer-ignore");

			host.remove();
		});

		it("hides media elements inside shadow root", () => {
			const host = document.createElement("div");
			document.body.appendChild(host);
			const root = host.attachShadow({ mode: "open" });

			hideShadowRoot(root);
			const style = root.querySelector("#phantom-ui-shadow-hide") as HTMLStyleElement;
			expect(style.textContent).to.include("img");
			expect(style.textContent).to.include("svg");
			expect(style.textContent).to.include("opacity: 0");

			host.remove();
		});
	});
});
