# Nested data specification

- [Nested data specification](#nested-data-specification)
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
    - [Path resolution](#path-resolution)
    - [Supported features](#supported-features)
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
| 1 | 2026-12-04 | Moved from the wiki (Grid-binding-to-data-source-with-nested-properties) and updated to the current implementation (22.4.0) |

## Overview

A grid column can be bound to a property of a nested object in the data records. The column `field` is a property path with `.` between the property names, for example `user.name.first`. The grid reads the value at that path for rendering and for its data operations, and writes the edited value back into the nested object of the record. No extra configuration or API is needed.

### Objectives

- Render values of nested objects without flattening the data.
- Let sorting, grouping, filtering, summaries, editing, validation, copying, cell merging and exporting work on columns bound to nested properties.

### Acceptance criteria

1. A column with `field="user.name.first"` shows `record.user.name.first` for every record.
2. Sorting, grouping and filtering (including the Excel-style filter list) by that column use the nested value.
3. Editing a cell of that column, through the UI or `updateCell`, sets `record.user.name.first` and keeps the other properties of `record.user` and `record.user.name`.
4. `updateRow` with a partial nested object (`{ user: { name: { first: 'A' } } }`) merges it into the record.

## User stories

### End-user stories

- As an end user, I want to see, sort, filter and edit values that come from nested objects the same way as any other column.

### Developer stories

- As a developer, I want to bind a column to a nested property with a path, so that I do not have to flatten my data.
- As a developer, I want the built-in sorting, grouping, filtering, summaries, editing, copy and export to work with these columns out of the box.

## Functionality

### End-user experience

Columns bound to nested properties look and behave like the other columns.

### Developer experience

```html
<igx-grid [data]="employees" primaryKey="id">
    <igx-column field="id" dataType="number"></igx-column>
    <igx-column field="user.name.first" header="First name" [editable]="true"></igx-column>
    <igx-column field="user.age" header="Age" dataType="number" [sortable]="true"></igx-column>
</igx-grid>
```

```typescript
employees = [
    { id: 1, user: { name: { first: 'John', last: 'Doe' }, age: 30 } },
    { id: 2, user: { name: { first: 'Jane', last: 'Doe' }, age: 23 } }
];
```

The path is used wherever a field name is expected:

```typescript
this.grid.sort({ fieldName: 'user.age', dir: SortingDirection.Asc });
this.grid.filter('user.name.first', 'Jane', IgxStringFilteringOperand.instance().condition('equals'));
this.grid.updateCell('Johnny', 1, 'user.name.first');
this.grid.updateRow({ user: { name: { first: 'Johnny' } } }, 1);
const column = this.grid.getColumnByName('user.name.first');
```

### Path resolution

- A column has a nested path when its `field` contains `.`. The path is split on `.`.
- Reading: the grid walks the record property by property. When a property on the path is missing, or a value on the path is not an object, the value is `undefined`.
- Writing: the grid builds an object from the path and the new value (`user.name.first` and `'A'` give `{ user: { name: { first: 'A' } } }`) and merges it into the record. With batch editing, that object is the `newValue` of the update transaction.
- Auto-generated columns (`autoGenerate`) use the top-level keys of the first record. To show a nested value, declare a column with the path.

### Supported features

| Feature | Behavior with a nested path |
|---|---|
| Cell rendering | The cell shows the resolved value, formatted by the column `dataType`, `formatter` and `pipeArgs`. |
| Sorting and grouping | The default sorting strategy compares the resolved values. Grouping uses the same values for the group rows. |
| Filtering | The default filtering strategy, the filtering row, the Excel-style filter unique values and the advanced filtering use the resolved values. |
| Summaries | The summary operands receive the resolved values. |
| Editing | Cell editing, row editing, `updateCell` and `updateRow` write into the nested object. |
| Validation | The validators receive the resolved value. |
| Copy | `getSelectedData()` and the copied text use the field path (or the column header, when headers are requested) as the key and the resolved value as the value. |
| Cell merging | The default merge strategy compares the resolved values. |
| Search | `findNext` and `findPrev` search the resolved values, passed through the column `formatter`, or formatted with the grid locale for `number` and `date` columns. |
| Conditional styling | `cellClasses` and `cellStyles` callbacks receive the resolved cell value. |
| Exporting | The Excel, CSV and PDF exporters export the resolved values. |

Custom sorting, filtering and merge strategies can resolve the path themselves; see the [sorting specification](sorting.specification.md) and the [filtering per column specification](filtering/filtering-per-column.specification.md).

### Grid types

| Grid type | Nested paths |
|---|---|
| Grid, tree grid, hierarchical grid and row islands | Column fields support nested paths as described above. |
| Hierarchical grid | The `key` of a row island can be a nested path (`details.orders`); the child grid data is read from that path. |
| Tree grid | `childDataKey` and `foreignKey` must be top-level fields. |
| Pivot grid | The pivot grid columns are generated from the pivot configuration; nested paths in the configuration are not covered by this specification. See the [pivot grid specification](../../pivot-grid/specification.md). |

### Localization

None.

### Keyboard navigation

None.

## API

### Inputs

None. Nested paths are set through the existing `field` input of `igx-column`.

### Outputs

None.

### Methods

None.

### Properties

None.

### Templates and directives

None. Column templates receive the resolved value as the cell value.

### Theming

None.

## Accessibility

### ARIA support

None. Cells of nested columns render the same ARIA attributes as the other cells. The ID of the validation error element of a cell contains the column `field` (`<gridId>_<field>_<rowIndex>_error`), so it contains `.` for a nested path; the `.` character is valid in an HTML `id`.

### RTL support

None.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Keys with dots | A top-level property whose name contains `.` cannot be bound, because the field is always treated as a path. |
| Key fields | `primaryKey`, `foreignKey` and the tree grid `childDataKey` are read as top-level fields. Nested paths are not supported for them. See the [primary key specification](primary-key.specification.md). |
| Auto-generation | `autoGenerate` creates columns only for top-level keys. |

## References

- [Grid README](../../grid/README.md)
- [Grid documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/grid)
- [Grid specification](../../grid/specification.md)
- [Columns specification](columns/specification.md)
- [Editing specification](editing.specification.md)
- [Clipboard specification](clipboard.specification.md)
- [Primary key specification](primary-key.specification.md)
