import { expect, fixture, html } from "@open-wc/testing";
import type { ReactiveController, ReactiveControllerHost } from "lit";
import { GRAPHIC_ATTR, SHIMMER_IGNORE_ATTR } from "../src/constants.js";
import { ContentVisibilityController } from "../src/content-visibility.js";

class MockHost implements ReactiveControllerHost {
	pierceShadow = false;
	updateComplete = Promise.resolve(true);
	private controllers: ReactiveController[] = [];

	addController(c: ReactiveController): void {
		this.controllers.push(c);
	}

	removeController(_c: ReactiveController): void {
		this.controllers = this.controllers.filter((x) => x !== _c);
	}

	requestUpdate(): void {}

	simulateDisconnect(): void {
		for (const c of this.controllers) c.hostDisconnected?.();
	}
}

describe("ContentVisibilityController", () => {
	describe("inert management", () => {
		it("makes root elements inert when applied", async () => {
			const el = await fixture(html`
				<div id="root" style="width:200px;">
					<button>Action</button>
				</div>
			`);
			const host = new MockHost();
			const ctrl = new ContentVisibilityController(host as MockHost & { pierceShadow: boolean });

			ctrl.apply([el]);
			expect(el.hasAttribute("inert")).to.be.true;
		});

		it("removes inert on restore", async () => {
			const el = await fixture(html`
				<div id="root" style="width:200px;">
					<button>Action</button>
				</div>
			`);
			const host = new MockHost();
			const ctrl = new ContentVisibilityController(host as MockHost & { pierceShadow: boolean });

			ctrl.apply([el]);
			expect(el.hasAttribute("inert")).to.be.true;

			ctrl.restore();
			expect(el.hasAttribute("inert")).to.be.false;
		});

		it("does not inert elements with data-shimmer-ignore", async () => {
			const el = await fixture(html`
				<div style="width:200px;">
					<button data-shimmer-ignore>Keep interactive</button>
				</div>
			`);
			const host = new MockHost();
			const ctrl = new ContentVisibilityController(host as MockHost & { pierceShadow: boolean });

			ctrl.apply([el]);
			const btn = el.querySelector("button") as Element;
			expect(btn.hasAttribute("inert")).to.be.false;
		});

		it("inerts siblings of data-shimmer-ignore elements", async () => {
			const el = await fixture(html`
				<div style="width:200px;">
					<button id="hidden">Hidden</button>
					<button id="keep" data-shimmer-ignore>Interactive</button>
				</div>
			`);
			const host = new MockHost();
			const ctrl = new ContentVisibilityController(host as MockHost & { pierceShadow: boolean });

			ctrl.apply([el]);
			const hidden = el.querySelector("#hidden") as Element;
			const keep = el.querySelector("#keep") as Element;
			expect(hidden.hasAttribute("inert")).to.be.true;
			expect(keep.hasAttribute("inert")).to.be.false;
		});

		it("does not clobber pre-existing inert attribute on restore", async () => {
			const el = await fixture(html`
				<div id="wrap" inert style="width:200px;">
					<button>Action</button>
				</div>
			`);
			const host = new MockHost();
			const ctrl = new ContentVisibilityController(host as MockHost & { pierceShadow: boolean });

			ctrl.apply([el]);
			ctrl.restore();
			expect(el.hasAttribute("inert")).to.be.true;
		});

		it("refreshes inert on subsequent apply calls", async () => {
			const el = await fixture(html`
				<div style="width:200px;">
					<button id="btn">Action</button>
				</div>
			`);
			const host = new MockHost();
			const ctrl = new ContentVisibilityController(host as MockHost & { pierceShadow: boolean });

			ctrl.apply([el]);
			expect(el.hasAttribute("inert")).to.be.true;

			const newBtn = document.createElement("button");
			newBtn.setAttribute(SHIMMER_IGNORE_ATTR, "");
			newBtn.textContent = "New";
			el.appendChild(newBtn);

			ctrl.apply([el]);
			expect(newBtn.hasAttribute("inert")).to.be.false;
		});
	});

	describe("masked graphic detection", () => {
		it("marks elements with mask-image as data-phantom-graphic", async () => {
			const el = await fixture(html`
				<div style="display:flex;">
					<span
						class="icon"
						style="display:inline-block;width:24px;height:24px;
							-webkit-mask-image:url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2224%22 height=%2224%22><rect width=%2224%22 height=%2224%22/></svg>');
							mask-image:url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2224%22 height=%2224%22><rect width=%2224%22 height=%2224%22/></svg>');
							background-color:#7aa2f7;"
					></span>
				</div>
			`);
			const host = new MockHost();
			const ctrl = new ContentVisibilityController(host as MockHost & { pierceShadow: boolean });

			ctrl.apply([el]);
			const icon = el.querySelector(".icon") as Element;
			expect(icon.hasAttribute(GRAPHIC_ATTR)).to.be.true;
		});

		it("does not mark plain elements as graphics", async () => {
			const el = await fixture(html`
				<div style="width:100px;height:40px;background:#333;">Text</div>
			`);
			const host = new MockHost();
			const ctrl = new ContentVisibilityController(host as MockHost & { pierceShadow: boolean });

			ctrl.apply([el]);
			expect(el.hasAttribute(GRAPHIC_ATTR)).to.be.false;
		});

		it("removes graphic marking on restore", async () => {
			const el = await fixture(html`
				<div style="display:flex;">
					<span
						class="icon"
						style="display:inline-block;width:24px;height:24px;
							-webkit-mask-image:url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2224%22 height=%2224%22><rect width=%2224%22 height=%2224%22/></svg>');
							mask-image:url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2224%22 height=%2224%22><rect width=%2224%22 height=%2224%22/></svg>');
							background-color:#7aa2f7;"
					></span>
				</div>
			`);
			const host = new MockHost();
			const ctrl = new ContentVisibilityController(host as MockHost & { pierceShadow: boolean });

			ctrl.apply([el]);
			const icon = el.querySelector(".icon") as Element;
			expect(icon.hasAttribute(GRAPHIC_ATTR)).to.be.true;

			ctrl.restore();
			expect(icon.hasAttribute(GRAPHIC_ATTR)).to.be.false;
		});
	});

	describe("shadow DOM piercing", () => {
		class ShadowComp extends HTMLElement {
			connectedCallback() {
				if (this.shadowRoot) return;
				const root = this.attachShadow({ mode: "open" });
				root.innerHTML = `<p style="margin:0;">Shadow text</p>`;
			}
		}

		before(() => {
			if (!customElements.get("cv-shadow-comp"))
				customElements.define("cv-shadow-comp", ShadowComp);
		});

		it("injects hiding styles into shadow roots when pierceShadow is true", async () => {
			const el = await fixture(html`
				<div style="width:200px;">
					<cv-shadow-comp></cv-shadow-comp>
				</div>
			`);
			const host = new MockHost();
			host.pierceShadow = true;
			const ctrl = new ContentVisibilityController(host as MockHost & { pierceShadow: boolean });

			ctrl.apply([el]);
			const comp = el.querySelector("cv-shadow-comp") as Element;
			const shadowStyle = comp.shadowRoot?.querySelector("#phantom-ui-shadow-hide");
			expect(shadowStyle).to.not.be.null;
		});

		it("does not inject into shadow roots when pierceShadow is false", async () => {
			const el = await fixture(html`
				<div style="width:200px;">
					<cv-shadow-comp></cv-shadow-comp>
				</div>
			`);
			const host = new MockHost();
			host.pierceShadow = false;
			const ctrl = new ContentVisibilityController(host as MockHost & { pierceShadow: boolean });

			ctrl.apply([el]);
			const comp = el.querySelector("cv-shadow-comp") as Element;
			const shadowStyle = comp.shadowRoot?.querySelector("#phantom-ui-shadow-hide");
			expect(shadowStyle).to.be.null;
		});

		it("removes shadow hiding styles on restore", async () => {
			const el = await fixture(html`
				<div style="width:200px;">
					<cv-shadow-comp></cv-shadow-comp>
				</div>
			`);
			const host = new MockHost();
			host.pierceShadow = true;
			const ctrl = new ContentVisibilityController(host as MockHost & { pierceShadow: boolean });

			ctrl.apply([el]);
			ctrl.restore();
			const comp = el.querySelector("cv-shadow-comp") as Element;
			const shadowStyle = comp.shadowRoot?.querySelector("#phantom-ui-shadow-hide");
			expect(shadowStyle).to.be.null;
		});
	});

	describe("hostDisconnected", () => {
		it("restores all state on host disconnect", async () => {
			const el = await fixture(html`
				<div style="width:200px;">
					<button>Action</button>
				</div>
			`);
			const host = new MockHost();
			const ctrl = new ContentVisibilityController(host as MockHost & { pierceShadow: boolean });

			ctrl.apply([el]);
			expect(el.hasAttribute("inert")).to.be.true;

			host.simulateDisconnect();
			expect(el.hasAttribute("inert")).to.be.false;
		});
	});

	describe("multiple roots", () => {
		it("handles multiple root elements", async () => {
			const el1 = await fixture(html`
				<div style="width:200px;"><button>A</button></div>
			`);
			const el2 = await fixture(html`
				<div style="width:200px;"><button>B</button></div>
			`);
			const host = new MockHost();
			const ctrl = new ContentVisibilityController(host as MockHost & { pierceShadow: boolean });

			ctrl.apply([el1, el2]);
			expect(el1.hasAttribute("inert")).to.be.true;
			expect(el2.hasAttribute("inert")).to.be.true;

			ctrl.restore();
			expect(el1.hasAttribute("inert")).to.be.false;
			expect(el2.hasAttribute("inert")).to.be.false;
		});
	});
});
