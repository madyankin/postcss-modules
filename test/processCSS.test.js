import path from "node:path";
import { processCSS } from "../src/processCSS";

it("processes CSS with the Node filesystem composition root", async () => {
	await expect(
		processCSS(".button {}", "/styles/button.css", {
			generateScopedName: (name) => `_${name}`,
		}),
	).resolves.toEqual({ button: "_button" });
});

it("rejects missing composed classes but accepts a class named undefined", async () => {
	const filename = path.join(__dirname, "fixtures/in/entry.css");
	const compose = (name) =>
		processCSS(`.card { composes: ${name} from "./undefined.css"; }`, filename, {
			generateScopedName: (local) => local,
		});

	await expect(compose("missing")).rejects.toThrow('No export "missing" in "./undefined.css"');
	await expect(compose("undefined")).resolves.toEqual({ card: "card undefined" });
});
