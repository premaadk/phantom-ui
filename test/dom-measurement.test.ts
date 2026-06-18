import { expect, fixture, html } from "@open-wc/testing";
import {
	createResizeObserver,
	extractContainerInfo,
	extractElementInfo,
} from "../src/dom-measurement.js";

describe("dom-measurement", () => {
	describe("extractElementInfo", () => {
		it("treats an empty div as a leaf element (no non-void children)", async () => {
			const el = await fixture(html`<div style="width:200px;height:100px;"></div>`);
			const rect = el.getBoundingClientRect();
			const result = extractElementInfo(el, rect);
			expect(result.length).to.equal(1);
			expect(result[0].width).to.equal(200);
			expect(result[0].height).to.equal(100);
		});

		it("measures a leaf text element", async () => {
			const el = await fixture(html`
				<div style="width:200px;">
					<p style="width:100px;height:20px;">Hello</p>
				</div>
			`);
			const rect = el.getBoundingClientRect();
			const result = extractElementInfo(el, rect);
			expect(result.length).to.equal(1);
			expect(result[0].width).to.be.greaterThan(0);
			expect(result[0].height).to.be.greaterThan(0);
		});

		it("treats IMG as a leaf element", async () => {
			const el = await fixture(html`
				<div style="width:200px;height:100px;">
					<img style="width:48px;height:48px;" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" />
				</div>
			`);
			const rect = el.getBoundingClientRect();
			const result = extractElementInfo(el, rect);
			expect(result.length).to.equal(1);
		});

		it("treats SVG as a leaf element", async () => {
			const el = await fixture(html`
				<div style="width:200px;height:100px;">
					<svg width="24" height="24"><rect width="24" height="24"/></svg>
				</div>
			`);
			const rect = el.getBoundingClientRect();
			const result = extractElementInfo(el, rect);
			expect(result.length).to.equal(1);
		});

		it("treats BUTTON as a leaf element", async () => {
			const el = await fixture(html`
				<div style="width:200px;">
					<button style="width:80px;height:32px;">Click</button>
				</div>
			`);
			const rect = el.getBoundingClientRect();
			const result = extractElementInfo(el, rect);
			expect(result.length).to.equal(1);
		});

		it("treats INPUT as a leaf element", async () => {
			const el = await fixture(html`
				<div style="width:200px;">
					<input style="width:150px;height:28px;" value="text" />
				</div>
			`);
			const rect = el.getBoundingClientRect();
			const result = extractElementInfo(el, rect);
			expect(result.length).to.equal(1);
		});

		it("treats TEXTAREA as a leaf element", async () => {
			const el = await fixture(html`
				<div style="width:200px;">
					<textarea style="width:150px;height:60px;">content</textarea>
				</div>
			`);
			const rect = el.getBoundingClientRect();
			const result = extractElementInfo(el, rect);
			expect(result.length).to.equal(1);
		});

		it("treats VIDEO as a leaf element", async () => {
			const el = await fixture(html`
				<div style="width:200px;">
					<video style="width:160px;height:90px;"></video>
				</div>
			`);
			const rect = el.getBoundingClientRect();
			const result = extractElementInfo(el, rect);
			expect(result.length).to.equal(1);
		});

		it("treats CANVAS as a leaf element", async () => {
			const el = await fixture(html`
				<div style="width:200px;">
					<canvas width="100" height="50"></canvas>
				</div>
			`);
			const rect = el.getBoundingClientRect();
			const result = extractElementInfo(el, rect);
			expect(result.length).to.equal(1);
		});

		it("treats HR as a leaf element", async () => {
			const el = await fixture(html`
				<div style="width:200px;">
					<hr style="width:200px;height:2px;" />
				</div>
			`);
			const rect = el.getBoundingClientRect();
			const result = extractElementInfo(el, rect);
			expect(result.length).to.equal(1);
		});

		it("recurses into container elements", async () => {
			const el = await fixture(html`
				<div style="width:200px;">
					<div>
						<span style="display:inline-block;width:80px;height:16px;">A</span>
						<span style="display:inline-block;width:60px;height:16px;">B</span>
					</div>
				</div>
			`);
			const rect = el.getBoundingClientRect();
			const result = extractElementInfo(el, rect);
			expect(result.length).to.equal(2);
		});

		it("skips elements with data-shimmer-ignore", async () => {
			const el = await fixture(html`
				<div style="width:200px;">
					<p style="width:100px;height:20px;">Visible</p>
					<p style="width:100px;height:20px;" data-shimmer-ignore>Ignored</p>
				</div>
			`);
			const rect = el.getBoundingClientRect();
			const result = extractElementInfo(el, rect);
			expect(result.length).to.equal(1);
		});

		it("captures element with data-shimmer-no-children as one block", async () => {
			const el = await fixture(html`
				<div style="width:200px;height:80px;" data-shimmer-no-children>
					<span style="display:inline-block;width:60px;height:16px;">A</span>
					<span style="display:inline-block;width:60px;height:16px;">B</span>
					<span style="display:inline-block;width:60px;height:16px;">C</span>
				</div>
			`);
			const rect = el.getBoundingClientRect();
			const result = extractElementInfo(el, rect);
			expect(result.length).to.equal(1);
		});

		it("uses data-shimmer-width/height overrides", async () => {
			const el = await fixture(html`
				<div style="width:200px;">
					<span
						style="display:inline-block;width:50px;height:16px;"
						data-shimmer-width="120"
						data-shimmer-height="30"
					>Text</span>
				</div>
			`);
			const rect = el.getBoundingClientRect();
			const result = extractElementInfo(el, rect);
			expect(result.length).to.equal(1);
			expect(result[0].width).to.equal(120);
			expect(result[0].height).to.equal(30);
		});

		it("includes zero-size elements when override attributes are set", async () => {
			const el = await fixture(html`
				<div style="width:200px;height:100px;">
					<div style="width:0;height:0;" data-shimmer-width="80" data-shimmer-height="20">Hidden</div>
				</div>
			`);
			const rect = el.getBoundingClientRect();
			const result = extractElementInfo(el, rect);
			expect(result.length).to.equal(1);
			expect(result[0].width).to.equal(80);
			expect(result[0].height).to.equal(20);
		});

		it("skips zero-size elements without override attributes", async () => {
			const el = await fixture(html`
				<div style="width:200px;height:100px;">
					<span style="display:inline-block;width:0;height:0;">Empty</span>
				</div>
			`);
			const rect = el.getBoundingClientRect();
			const result = extractElementInfo(el, rect);
			expect(result.length).to.equal(0);
		});

		it("preserves border radius from computed style", async () => {
			const el = await fixture(html`
				<div style="width:200px;">
					<img style="width:48px;height:48px;border-radius:50%;" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" />
				</div>
			`);
			const rect = el.getBoundingClientRect();
			const result = extractElementInfo(el, rect);
			expect(result.length).to.equal(1);
			expect(result[0].borderRadius).to.equal("50%");
		});

		it("uses empty string for border radius of 0px", async () => {
			const el = await fixture(html`
				<div style="width:200px;">
					<span style="display:inline-block;width:80px;height:16px;border-radius:0px;">Text</span>
				</div>
			`);
			const rect = el.getBoundingClientRect();
			const result = extractElementInfo(el, rect);
			expect(result.length).to.equal(1);
			expect(result[0].borderRadius).to.equal("");
		});

		it("computes positions relative to parentRect", async () => {
			const el = await fixture(html`
				<div style="width:200px;padding:10px;">
					<span style="display:inline-block;width:80px;height:16px;">Text</span>
				</div>
			`);
			const rect = el.getBoundingClientRect();
			const result = extractElementInfo(el, rect);
			expect(result.length).to.equal(1);
			expect(result[0].x).to.be.at.least(0);
			expect(result[0].y).to.be.at.least(0);
		});

		it("ignores BR and WBR as void tags when detecting leaf elements", async () => {
			const el = await fixture(html`
				<div style="width:200px;">
					<p style="width:100px;height:20px;">Line 1<br/>Line 2</p>
				</div>
			`);
			const rect = el.getBoundingClientRect();
			const result = extractElementInfo(el, rect);
			expect(result.length).to.equal(1);
		});

		it("measures table cell text width instead of full cell width", async () => {
			const el = await fixture(html`
				<table style="width:400px;">
					<tr>
						<td style="width:200px;">Short</td>
					</tr>
				</table>
			`);
			const rect = el.getBoundingClientRect();
			const result = extractElementInfo(el, rect);
			expect(result.length).to.equal(1);
			expect(result[0].width).to.be.lessThanOrEqual(200);
		});

		it("measures TH cells as well", async () => {
			const el = await fixture(html`
				<table style="width:400px;">
					<thead>
						<tr>
							<th style="width:200px;">Header</th>
						</tr>
					</thead>
				</table>
			`);
			const rect = el.getBoundingClientRect();
			const result = extractElementInfo(el, rect);
			expect(result.length).to.equal(1);
		});

		describe("pierce-shadow mode", () => {
			class TestShadow extends HTMLElement {
				connectedCallback() {
					if (this.shadowRoot) return;
					const root = this.attachShadow({ mode: "open" });
					root.innerHTML = `<p style="width:100px;height:20px;margin:0;"><slot></slot></p>`;
				}
			}

			before(() => {
				if (!customElements.get("test-shadow")) customElements.define("test-shadow", TestShadow);
			});

			it("descends into open shadow roots when pierceShadow is true", async () => {
				const el = await fixture(html`
					<div style="width:200px;">
						<test-shadow style="display:block;width:200px;">Text</test-shadow>
					</div>
				`);
				const rect = el.getBoundingClientRect();
				const result = extractElementInfo(el, rect, true);
				expect(result.length).to.be.greaterThanOrEqual(1);
			});

			it("treats shadow host as leaf when pierceShadow is false", async () => {
				const el = await fixture(html`
					<div style="width:200px;">
						<test-shadow style="display:block;width:200px;">Text</test-shadow>
					</div>
				`);
				const rect = el.getBoundingClientRect();
				const result = extractElementInfo(el, rect, false);
				expect(result.length).to.equal(1);
			});
		});
	});

	describe("extractContainerInfo", () => {
		it("returns null for zero-size element", async () => {
			const el = await fixture(html`<div style="width:0;height:0;"></div>`);
			const rect = el.getBoundingClientRect();
			const result = extractContainerInfo(el, rect);
			expect(result).to.be.null;
		});

		it("returns null for transparent element with no border or shadow", async () => {
			const el = await fixture(html`
				<div style="width:200px;height:100px;background:transparent;"></div>
			`);
			const rect = el.getBoundingClientRect();
			const result = extractContainerInfo(el, rect);
			expect(result).to.be.null;
		});

		it("extracts background color", async () => {
			const el = await fixture(html`
				<div style="width:200px;height:100px;background-color:rgb(26, 27, 38);"></div>
			`);
			const parentRect = el.getBoundingClientRect();
			const result = extractContainerInfo(el, parentRect);
			expect(result).to.not.be.null;
			expect(result?.backgroundColor).to.include("26");
		});

		it("extracts border info", async () => {
			const el = await fixture(html`
				<div style="width:200px;height:100px;border:2px solid rgb(41, 46, 66);"></div>
			`);
			const parentRect = el.getBoundingClientRect();
			const result = extractContainerInfo(el, parentRect);
			expect(result).to.not.be.null;
			expect(result?.border).to.include("2px");
			expect(result?.border).to.include("solid");
		});

		it("extracts box-shadow", async () => {
			const el = await fixture(html`
				<div style="width:200px;height:100px;box-shadow:0 2px 4px rgba(0,0,0,0.2);"></div>
			`);
			const parentRect = el.getBoundingClientRect();
			const result = extractContainerInfo(el, parentRect);
			expect(result).to.not.be.null;
			expect(result?.boxShadow).to.not.equal("");
		});

		it("extracts border radius", async () => {
			const el = await fixture(html`
				<div style="width:200px;height:100px;background:#333;border-radius:8px;"></div>
			`);
			const parentRect = el.getBoundingClientRect();
			const result = extractContainerInfo(el, parentRect);
			expect(result).to.not.be.null;
			expect(result?.borderRadius).to.equal("8px");
		});

		it("uses empty borderRadius for 0px", async () => {
			const el = await fixture(html`
				<div style="width:200px;height:100px;background:#333;border-radius:0px;"></div>
			`);
			const parentRect = el.getBoundingClientRect();
			const result = extractContainerInfo(el, parentRect);
			expect(result).to.not.be.null;
			expect(result?.borderRadius).to.equal("");
		});

		it("returns empty backgroundColor for transparent backgrounds", async () => {
			const el = await fixture(html`
				<div style="width:200px;height:100px;border:1px solid #333;"></div>
			`);
			const parentRect = el.getBoundingClientRect();
			const result = extractContainerInfo(el, parentRect);
			expect(result).to.not.be.null;
			expect(result?.backgroundColor).to.equal("");
		});

		it("returns empty border for elements with no border", async () => {
			const el = await fixture(html`
				<div style="width:200px;height:100px;background:#333;"></div>
			`);
			const parentRect = el.getBoundingClientRect();
			const result = extractContainerInfo(el, parentRect);
			expect(result).to.not.be.null;
			expect(result?.border).to.equal("");
		});

		it("returns empty boxShadow for elements without shadow", async () => {
			const el = await fixture(html`
				<div style="width:200px;height:100px;background:#333;"></div>
			`);
			const parentRect = el.getBoundingClientRect();
			const result = extractContainerInfo(el, parentRect);
			expect(result).to.not.be.null;
			expect(result?.boxShadow).to.equal("");
		});

		it("computes position relative to parentRect", async () => {
			const wrapper = await fixture(html`
				<div style="width:400px;height:300px;padding:20px;">
					<div id="child" style="width:200px;height:100px;background:#333;"></div>
				</div>
			`);
			const parentRect = wrapper.getBoundingClientRect();
			const child = wrapper.querySelector("#child") as Element;
			const result = extractContainerInfo(child, parentRect);
			expect(result).to.not.be.null;
			expect(result?.x).to.be.at.least(0);
			expect(result?.y).to.be.at.least(0);
		});
	});

	describe("createResizeObserver", () => {
		it("returns a ResizeObserver", async () => {
			const el = await fixture(html`<div style="width:100px;height:50px;">X</div>`);
			const observer = createResizeObserver(el, () => {});
			expect(observer).to.be.instanceOf(ResizeObserver);
			observer.disconnect();
		});

		it("calls callback on resize via rAF", async () => {
			const el = (await fixture(
				html`<div style="width:100px;height:50px;">X</div>`,
			)) as HTMLElement;
			let callCount = 0;
			const observer = createResizeObserver(el, () => {
				callCount++;
			});
			el.style.width = "200px";
			await new Promise((r) => setTimeout(r, 200));
			expect(callCount).to.be.greaterThan(0);
			observer.disconnect();
		});
	});
});
