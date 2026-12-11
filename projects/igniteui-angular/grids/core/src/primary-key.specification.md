# Primary key specification

- [Primary key specification](#primary-key-specification)
  - [Revision history](#revision-history)
  - [Overview](#overview)
    - [Objectives](#objectives)
    - [Acceptance criteria](#acceptance-criteria)
  - [User stories](#user-stories)
    - [End-user stories](#end-user-stories)
    - [Developer stories](#developer-stories)
  - [Functionality](#functionality)
    - [End-user experience](#end-user-experience)
    - [Developer experience](#developer-experience)
    - [Row identifier](#row-identifier)
    - [Features that use the row identifier](#features-that-use-the-row-identifier)
    - [Grid types](#grid-types)
    - [Localization](#localization)
    - [Keyboard navigation](#keyboard-navigation)
  - [API](#api)
    - [Inputs](#inputs)
    - [Outputs](#outputs)
    - [Methods](#methods)
    - [Properties](#properties)
    - [Templates and directives](#templates-and-directives)
    - [Theming](#theming)
  - [Accessibility](#accessibility)
    - [ARIA support](#aria-support)
    - [RTL support](#rtl-support)
  - [Assumptions and limitations](#assumptions-and-limitations)
  - [References](#references)

## Revision history

| Version | Date | Notes |
|---|---|---|
| 1 | 2026-12-04 | Moved from the wiki (IgxGrid-primaryKey-Specification) and updated to the current implementation (22.4.0) |

## Overview

The `primaryKey` input of the grids names the data field whose value identifies a record. The grids use that value as the row identifier (the row ID, or `rowKey`) for API calls, selection, editing, row pinning, row expansion and transactions. Because the identifier is a value in the record and not the position of the row, it stays valid when the data is sorted, filtered, grouped, paged or virtualized.

When `primaryKey` is not set, the row identifier is the data record object itself.

### Objectives

- Identify a record independently of its index in the current view.
- Let the API address rows that are outside the viewport, on another page or filtered out.
- Keep row selection, row pinning, row expansion and pending transactions bound to the same records while the view changes.

### Acceptance criteria

1. With `primaryKey` set, the row identifier is `record[primaryKey]`; without it, the row identifier is the record object.
2. The API methods that take a row identifier (`deleteRow`, `updateCell`, `updateRow`, `getRowData`, `selectRows`, `pinRow`, `expandRow` and others) accept the primary key value.
3. `deleteRow`, `updateCell` and `updateRow` do nothing when `primaryKey` is not set.
4. When the first data record has no property with the `primaryKey` name, the grid logs a warning to the console.
5. With `rowEditable` set and no `primaryKey`, cells and rows do not enter edit mode, and the grid logs a warning.

## User stories

### End-user stories

- As an end user, I want the rows I selected to stay selected when they scroll out of view, or when the data is sorted or filtered, so that my selection is not lost.
- As an end user, I want my edits and pinned rows to stay with the same records when the view changes.

### Developer stories

- As a developer, I want to address a row by its unique value, so that I can update, delete, select or pin a row that is not in the viewport.
- As a developer, I want to get a reference to a row that matches an external value (for example an ID the user typed), regardless of whether the row is currently rendered.

## Functionality

### End-user experience

The primary key has no visible UI. It makes selection, editing, pinning and expansion follow the records when the user sorts, filters, groups, pages or scrolls.

### Developer experience

Set `primaryKey` to the name of a field with unique values:

```html
<igx-grid [data]="products" primaryKey="ProductID" [autoGenerate]="true"></igx-grid>
```

```typescript
products = [
    { ProductID: 'A1', ProductName: 'Chai', UnitPrice: 18 },
    { ProductID: 'A2', ProductName: 'Chang', UnitPrice: 19 },
    { ProductID: 'A3', ProductName: 'Aniseed Syrup', UnitPrice: 10 }
];
```

Then pass the key value to the API:

```typescript
this.grid.updateCell('Green tea', 'A1', 'ProductName');
this.grid.updateRow({ ProductID: 'A2', ProductName: 'Chang', UnitPrice: 20 }, 'A2');
this.grid.deleteRow('A3');
this.grid.selectRows(['A1', 'A2'], true);
this.grid.pinRow('A1');

const row = this.grid.getRowByKey('A2');
const cell = this.grid.getCellByKey('A2', 'UnitPrice');
const data = this.grid.getRowData('A2');
```

### Row identifier

| `primaryKey` | Row identifier (`row.key`, `rowKey` in event arguments) |
|---|---|
| Set | The value of the `primaryKey` field of the record. |
| Not set | The data record object. |

- The grid reads the key with `record[primaryKey]`. Nested paths (`'a.b'`) are not resolved for the primary key; see [nested data](nested-data.specification.md).
- `getRowData(rowSelector)` returns the record with that key from the data, including pending transactions when batch editing is on. It returns `{}` when no record matches, and returns `rowSelector` unchanged when `primaryKey` is not set.
- `getRowByKey(key)` and `getCellByKey(key, field)` find the record by `record[primaryKey] === key`, or by reference when `primaryKey` is not set. They return `undefined` when the record is not in the current data view (for example on another page or in a collapsed group).
- The grid checks the key when `primaryKey` or `data` changes: when the first record has no property with that name, it logs ``Field "<primaryKey>" is not defined in the data. Set `primaryKey` to a valid field.`` It checks each `primaryKey` and `data` combination once.

### Features that use the row identifier

| Feature | Use of the row identifier |
|---|---|
| CRUD API | `deleteRow`, `updateCell` and `updateRow` require `primaryKey` and do nothing without it. `addRow` works without it. See the [editing specification](editing.specification.md). |
| Row editing | Requires `primaryKey`. Without it, entering edit mode logs ``The grid must have a `primaryKey` specified when using `rowEditable`!`` and neither the cell nor the row enters edit mode. |
| Row adding UI | The new record gets a temporary key: a UUID when the key values are strings, a negative number otherwise. See the [add row specification](add-row.specification.md). |
| Batch editing | Transactions are stored by row identifier. See the [transaction service specification](../../../core/src/services/transaction/specification.md). |
| Editing the key | When the key cell of a pinned or selected row is edited, the row stays pinned or selected under the new key. `updateRow` with a new key value keeps the selection, but not the pinning. |
| Row selection | `selectedRows`, `selectRows` and `deselectRows` use row identifiers. See the [row selection specification](selection/row-selection.specification.md). |
| Row pinning | `pinRow` and `unpinRow` take a row identifier. See the [row pinning specification](row-pinning.specification.md). |
| Row expansion | `expansionStates` is keyed by row identifier; `expandRow`, `collapseRow` and `toggleRow` take one. See the [master-detail specification](../../grid/master-detail.specification.md). |
| Validation | Validation state is stored by row identifier. See the [validation specification](validation.specification.md). |

### Grid types

| Grid type | Primary key |
|---|---|
| Grid (`igx-grid`) | As described above. |
| Tree grid (`igx-tree-grid`) | Flat, self-referencing data is built into a hierarchy from `primaryKey` and `foreignKey`. Hierarchical data uses `childDataKey`, and `primaryKey` is then optional. See the [tree grid specification](../../tree-grid/specification.md). |
| Hierarchical grid (`igx-hierarchical-grid`, `igx-row-island`) | Each level has its own `primaryKey`. The row identifier of a parent row identifies its child grid. See the [hierarchical grid specification](../../hierarchical-grid/specification.md). |
| Pivot grid (`igx-pivot-grid`) | The rows are generated from the pivot configuration and do not use a primary key. |

### Localization

None.

### Keyboard navigation

None.

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `primaryKey` | `string` | `undefined` | The name of the data field that holds the unique identifier of a record. Declared on `IgxGridBaseDirective`. |

### Outputs

None. The editing, row adding, row deleting, row pinning and row toggle events carry the row identifier in their `rowKey` property; the `rowID` and `primaryKey` properties of the event arguments are **Deprecated** since 17.1.0; use `rowKey`.

### Methods

These methods take a row identifier. They are declared on the grids; see the [grid specification](../../grid/specification.md) for the full list.

| Signature | Description |
|---|---|
| `getRowByKey(key: any): RowType` | Returns the row with that identifier, or `undefined` when it is not in the data view. |
| `getCellByKey(rowSelector: any, columnField: string): CellType` | Returns the cell of the row with that identifier in the given column. |
| `getRowData(rowSelector: any): any` | Returns the data record with that identifier. |
| `deleteRow(rowSelector: any): any` | Deletes the record and returns it. Requires `primaryKey`. |
| `updateCell(value: any, rowSelector: any, column: string): void` | Updates one field of the record. Requires `primaryKey`. |
| `updateRow(value: any, rowSelector: any): void` | Replaces the values of the record. Requires `primaryKey`. |

### Properties

| Name | Type | Description |
|---|---|---|
| `RowType.key` | `any` | The row identifier of the row. |
| `CellType.id` | `{ rowID, columnID, rowIndex }` | `rowID` is the row identifier of the cell's row. |

### Templates and directives

None.

### Theming

None.

## Accessibility

### ARIA support

None. The primary key does not change the rendered ARIA attributes.

### RTL support

None.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Unique values | The values of the key field must be unique. Duplicate values make the API, selection, pinning and editing address the wrong record. |
| Top-level field | The key must be a top-level field of the record. Nested paths are not supported for `primaryKey`, `foreignKey` or `childDataKey`. |
| Validation is a warning | A missing key field logs a warning; the grid does not throw. Only the first record is checked. |
| Key not set | `deleteRow`, `updateCell` and `updateRow` silently do nothing, and row editing does not start. |

## References

- [Grid README](../../grid/README.md)
- [Grid documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/grid)
- [Grid specification](../../grid/specification.md)
- [Editing specification](editing.specification.md)
- [Row selection specification](selection/row-selection.specification.md)
- [Row pinning specification](row-pinning.specification.md)
- [Master-detail specification](../../grid/master-detail.specification.md)
- [Nested data specification](nested-data.specification.md)
