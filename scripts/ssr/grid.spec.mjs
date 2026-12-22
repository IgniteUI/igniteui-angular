// Runs against dist/, so `npm run build:lib` has to have produced it.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { describe, test, before } from "node:test";

import "@angular/compiler"; // dist ships partial declarations; JIT links them at import time
import { Component, ErrorHandler } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { provideNoopAnimations } from "@angular/platform-browser/animations";
import { provideServerRendering, renderApplication } from "@angular/platform-server";

const BUNDLE = new URL("../../dist/igniteui-angular/fesm2022/igniteui-angular-grids-grid.mjs", import.meta.url);

// Angular reports an error that a component throws on the server to the ErrorHandler and still
// returns the page, so the errors are collected and checked.
async function renderGrid() {
  const { IgxGridComponent } = await import(BUNDLE);
  const errors = [];
  const App = Component({
    selector: "app-root",
    imports: [IgxGridComponent],
    template: `<igx-grid [data]="data" [autoGenerate]="true"></igx-grid>`,
  })(class {
    data = [{ ID: 1, Name: "One" }, { ID: 2, Name: "Two" }];
  });

  const html = await renderApplication(
    (context) =>
      bootstrapApplication(
        App,
        {
          providers: [
            provideServerRendering(),
            provideNoopAnimations(),
            { provide: ErrorHandler, useValue: { handleError: (error) => errors.push(error) } },
          ],
        },
        context,
      ),
    { document: "<!DOCTYPE html><html><head></head><body><app-root></app-root></body></html>", url: "/" },
  );

  return { html, errors };
}

describe("igx-grid server rendering", () => {
  before(() => {
    assert.ok(existsSync(BUNDLE), "dist is missing - run `npm run build:lib` before this suite");
  });

  test("renders without errors", async () => {
    const { html, errors } = await renderGrid();

    assert.deepEqual(errors.map(String), []);
    // On the server the structural styles of the grid are a <style> element in the head.
    assert.match(html, /<style[^>]*>[^<]*\.igx-grid__tr/);
  });
});
