import path from "node:path";
import { createImportedCSSProcessor } from "../src/processImportedCSS";

it("returns transformed CSS and extracted tokens together", async () => {
	const processImportedCSS = createImportedCSSProcessor([]);

	await expect(
		processImportedCSS(':export { button: "_button"; }', "/dependency.css", "A", jest.fn()),
	).resolves.toEqual({
		injectableSource: "",
		exportTokens: { button: '"_button"' },
	});
});

it("passes imports to the recursive path fetcher with a child dependency path", async () => {
	const pathFetcher = jest.fn(async () => ({ dependency: "_dependency" }));
	const processImportedCSS = createImportedCSSProcessor([]);

	const result = await processImportedCSS(
		':import("./dependency.css") { imported: dependency; }\n:export { local: imported; }',
		"/entry.css",
		"A",
		pathFetcher,
	);

	expect(pathFetcher).toHaveBeenCalledWith('"./dependency.css"', "/entry.css", "A\0");
	expect(result).toEqual({ injectableSource: "", exportTokens: { local: "_dependency" } });
});

it.each(["missing", "toString"])("rejects an import of a missing export %s", async (name) => {
	const processImportedCSS = createImportedCSSProcessor([]);
	const source = `:import("./dependency.css") {\n  imported: ${name};\n}`;
	const entry = path.resolve("entry.css");

	await expect(processImportedCSS(source, entry, "A", async () => ({}))).rejects.toMatchObject({
		name: "CssSyntaxError",
		reason: `No export "${name}" in "./dependency.css" (imported by ${entry})`,
		file: entry,
		line: 2,
	});
});

it("accepts an export literally named undefined", async () => {
	const processImportedCSS = createImportedCSSProcessor([]);
	const source =
		':import("./dependency.css") { imported: undefined; }\n:export { local: imported; }';

	await expect(
		processImportedCSS(source, "/entry.css", "A", async () => ({ undefined: "undefined" })),
	).resolves.toMatchObject({ exportTokens: { local: "undefined" } });
});
