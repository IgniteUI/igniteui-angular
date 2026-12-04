# Query builder specification

- [Query builder specification](#query-builder-specification)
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
    - [Entities, fields and the expression tree](#entities-fields-and-the-expression-tree)
    - [Sub-queries](#sub-queries)
    - [Drag and drop](#drag-and-drop)
    - [Localization](#localization)
    - [Keyboard navigation](#keyboard-navigation)
  - [API](#api)
    - [Inputs](#inputs)
    - [Outputs](#outputs)
    - [Methods](#methods)
    - [Properties](#properties)
    - [Query builder header](#query-builder-header)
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
| 1 | 2026-12-02 | Moved from the wiki (Query-Builder) and updated to the current implementation (22.4.0) |

## Overview

`igx-query-builder` (`IgxQueryBuilderComponent`) lets users build complex queries through the UI. The user selects an entity and the fields to return, then adds conditions (field, operator and value) and groups them with AND/OR logic. Conditions with the "In" and "Not In" operators contain a sub-query on a child entity. The result is an `IExpressionTree` object that can be serialized to JSON.

The query builder is also used by the grids for advanced filtering (`IgxAdvancedFilteringDialogComponent`).

### Objectives

- Provide a UI to create and edit complex filters as an expression tree.
- Offer the operators that match the data type of every field.
- Support nested queries (IN / NOT IN) on related entities.
- Output an object that describes the query.

### Acceptance criteria

1. The query builder loads and shows a predefined expression tree.
2. The user can add, edit and remove conditions and groups.
3. The operators offered for a field match its data type, or the developer-defined operators.
4. Each group shows whether AND or OR logic is applied, with a color code.
5. The query builder outputs an `IExpressionTree` for the current query.
6. The user can select the entity and the fields that the query returns.
7. The user can build nested queries with the "In" and "Not In" operators.
8. The user can reorder conditions, and move them between groups, with the mouse and the keyboard.
9. The developer can check, commit and discard the condition being edited.

## User stories

### End-user stories

- As an end user, I want to select the entity whose fields I filter.
- As an end user, I want to select the fields the query returns, or all fields at once.
- As an end user, I want to be warned before changing the entity clears my conditions, and to be able to cancel.
- As an end user, I want to add, edit and remove conditions, choosing the field, the operator and the value.
- As an end user, I want the operators to match the type of the selected field.
- As an end user, I want to add groups of conditions linked with AND or OR, switch the logic of a group, and ungroup it.
- As an end user, I want to see the field, operator and value of every condition, and the logic of every group, without opening them.
- As an end user, I want to add a condition or a group right after an existing condition.
- As an end user, I want to create sub-queries and recognize them without opening them.
- As an end user, I want to reorder conditions with the mouse or the keyboard.

### Developer stories

- As a developer, I want to define the entities and their fields, including child entities for sub-queries.
- As a developer, I want to set the initial expression tree and read the tree the user builds.
- As a developer, I want to set the operators of a field, or use the default ones for its data type.
- As a developer, I want to format how values are shown.
- As a developer, I want to template the search value input.
- As a developer, I want to set a header title.
- As a developer, I want to disable changing the entity or the return fields.
- As a developer, I want to check whether the current state can be committed, and commit or discard it.
- As a developer, I want to localize the texts and the formatting.

## Functionality

### End-user experience

Design hand-off: [Figma](https://www.figma.com/design/WoAgtVUe0C2dHN3W7xiG4k/branch/yITSB0vy2lgpaS6bHkyQQt/Query-Builder?node-id=2075-453&t=TJp32rvpOzjODkb6-0).

- The top section has a "From" entity select and a "Select" return fields combo. The combo has a "Select All" item. When an entity is changed after one was selected, a confirmation dialog is shown, unless `showEntityChangeDialog` is `false`. The dialog has a "Do not show this dialog again" checkbox that sets `showEntityChangeDialog` to `false`. Confirming the change clears all conditions.
- The "Where" section shows the root group. Each group has a vertical line colored by its logic and an AND/OR button. The button opens a menu with "Switch to ..." and "Ungroup" (disabled for the root group).
- Each condition is a chip with a drag indicator, the field, the operator and the value. A sub-query condition shows the entity and the return fields of the sub-query, and a tooltip lists the return fields.
- Hovering or focusing a condition shows an add button with "Add condition" and "Add group" items, which insert after the condition. A new group uses the opposite logic of its parent.
- Below the root group, "Condition" and "Group" buttons add to the root group. The "Group" button is shown once the root group exists. Both buttons are hidden while a condition is edited.
- Clicking a condition, or pressing `Enter` or `Space` on it, opens it in edit mode: a field select, an operator select, a value editor and commit and discard buttons. The value editor is a text or number input, a date picker, a time picker or a date-time input, depending on the field data type. The value editor is disabled for unary operators. The commit button is enabled only when the condition is valid (see [Query builder validation](query-builder-validation.specification.md)).
- The chips of the root query have a remove button. The chips of a sub-query have one only while the sub-query condition is edited. The chip of the edited condition is replaced by the editor.

### Developer experience

```html
<igx-query-builder [entities]="entities" [(expressionTree)]="tree">
    <igx-query-builder-header title="Orders query"></igx-query-builder-header>
</igx-query-builder>
```

Search value template. The context has the search value holder as `$implicit`, `selectedField`, `selectedCondition` and `defaultSearchValueTemplate`:

```html
<igx-query-builder [entities]="entities">
    <ng-template igxQueryBuilderSearchValue
                 let-searchValue
                 let-selectedField="selectedField"
                 let-selectedCondition="selectedCondition"
                 let-defaultSearchValueTemplate="defaultSearchValueTemplate">
        @if (selectedField?.field === 'Id' && selectedCondition === 'equals') {
            <input type="text" required [(ngModel)]="searchValue.value" />
        } @else {
            <ng-container *ngTemplateOutlet="defaultSearchValueTemplate"></ng-container>
        }
    </ng-template>
</igx-query-builder>
```

Committing from outside, for example from a dialog button:

```ts
if (this.queryBuilder.canCommit()) {
    this.queryBuilder.commit();
}
```

### Entities, fields and the expression tree

- `EntityType`: `name`, `fields: FieldType[]` and optional `childEntities: EntityType[]` for sub-queries.
- `FieldType`: `field`, `dataType`, and optional `label`, `header`, `filters` (an `IgxFilteringOperand`), `pipeArgs`, `editorOptions` (`dateTimeFormat` is the input format of date-time editors), `defaultTimeFormat`, `defaultDateTimeFormat` and `formatter(value, rowData)`. When `filters` is not set, the default operand for the data type is used. The field select shows `label`, then `header`, then `field`.
- `IExpressionTree`: `filteringOperands`, `operator` (`FilteringLogic.And` or `FilteringLogic.Or`), and optional `fieldName`, `entity` and `returnFields`. `returnFields` is `['*']` when all fields are selected.
- `IFilteringExpression`: `fieldName`, and optional `condition`, `conditionName`, `searchVal`, `searchTree` (the sub-query) and `ignoreCase`.
- When `entities` or `expressionTree` is set, the tree is recreated so that its conditions reference the operands of the matching fields.
- `expressionTreeChange` is emitted when the user changes the entity, the return fields, a group logic, ungroups a group, or commits, removes or moves a condition.

### Sub-queries

- Operators with `isNestedQuery` ("In" and "Not In") open a nested query builder in the condition editor. Its entity select lists the `childEntities` of the selected entity (or all entities when there are none), and its return field select allows one field. When the parent field exists in the child entity, it is selected as the return field.
- A sub-query can be committed without conditions, but it needs a return field.
- When the condition is committed, the sub-query is stored in `searchTree` and is shown only while the condition is in edit mode.
- Conditions of a sub-query cannot be dragged outside it.

### Drag and drop

- A condition can be dragged by its chip with the mouse. A drop ghost ("Drop here to insert") shows where it will be dropped. Dropping on a group places the condition inside it; dropping on the "Condition" button places it last in the root group. A group that loses its last condition is removed.
- `Escape` cancels a mouse drag; the condition stays in place.
- Focusing the drag indicator of a chip starts a keyboard drag (see [Keyboard navigation](#keyboard-navigation)).

### Localization

- Texts come from `IQueryBuilderResourceStrings` (`igx_query_builder_*`), for example the operator names (`igx_query_builder_filter_contains`, ...), `igx_query_builder_and_label` / `igx_query_builder_or_label`, `igx_query_builder_add_condition_root`, `igx_query_builder_add_group_root`, `igx_query_builder_add_condition`, `igx_query_builder_add_group`, `igx_query_builder_switch_group`, `igx_query_builder_ungroup`, `igx_query_builder_from_label`, `igx_query_builder_select_label`, the placeholders, the entity change dialog texts and `igx_query_builder_drop_ghost_text`.
- Set `resourceStrings` to override some or all of them; the rest follow the global i18n resources.
- `locale` sets the locale of the date, time and number formatting and of the pickers. When not set, the application locale is used.

### Keyboard navigation

| Keys | Description |
|---|---|
| `Tab` / `Shift` + `Tab` | Moves through the entity select, the return fields combo, the group buttons, the chips with their drag indicators and add buttons, the editor inputs and the "Condition" and "Group" buttons. |
| `Enter` / `Space` on a chip | Opens the condition in edit mode. |
| `Enter` / `Space` on a button | Activates the add, group (AND/OR) and remove buttons, and opens the date or time picker of the value editor. |
| `ArrowDown` / `ArrowUp` in a menu | Moves through the items of the add and group menus and the selects. |
| `Escape` in a menu | Closes the menu. |
| `ArrowUp` / `ArrowDown` on a drag indicator | Starts or continues a keyboard drag and moves the drop ghost up or down. |
| `Enter` / `Space` during a keyboard drag | Drops the condition at the drop ghost. Does nothing before the drop ghost is shown. |
| `Escape` during a drag | Cancels the drag and returns focus to the drag indicator (keyboard drag). |
| `Tab` / `Shift` + `Tab` during a keyboard drag | Ignored while the drop ghost is shown, so the focus stays on the drop location. |

During a keyboard drag, `ArrowUp`, `ArrowDown`, `Enter`, `Space` and `Escape` combined with `Shift`, `Ctrl`, `Alt` or `Meta`, and `Tab` combined with `Ctrl`, `Alt` or `Meta`, are not handled: they do not move, drop or cancel the condition, and the browser default runs. A held `ArrowUp` or `ArrowDown` moves the drop ghost once and keeps the page from scrolling. A key press during an IME composition is ignored.

`Enter` in the query builder inputs does not submit a surrounding `form`.

## API

### Inputs

| Name | Type | Default | Description |
|---|---|---|---|
| `entities` | `EntityType[]` | `undefined` | The entities and their fields. |
| `expressionTree` | `IExpressionTree` | `undefined` | The displayed expression tree. |
| `locale` | `string` | Application locale | The locale used for formatting. |
| `resourceStrings` | `IQueryBuilderResourceStrings` | Current global resource strings | Overrides the texts. |
| `showEntityChangeDialog` | `boolean` | `true` | Shows a confirmation dialog when the entity is changed. |
| `disableEntityChange` | `boolean` | `false` | Disables the root entity select after the initial selection. |
| `disableReturnFieldsChange` | `boolean` | `false` | Disables the root return fields combo. |
| `searchValueTemplate` | `TemplateRef<IgxQueryBuilderSearchValueContext>` | `undefined` | The search value template. Takes precedence over an `igxQueryBuilderSearchValue` template. |
| `fields` | `FieldType[]` | `undefined` | **Deprecated** since 19.1.0; use `entities`. Wraps the fields in a single unnamed entity. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `expressionTreeChange` | `EventEmitter<IExpressionTree>` | Emitted when the user changes the expression tree. Not emitted by `commit()`. |

### Methods

| Signature | Description |
|---|---|
| `canCommit(): boolean` | Returns `true` when return fields are selected and the edited condition, if any, is empty or valid. |
| `commit(): void` | Commits the edited condition. An empty edited condition is removed. Throws an error when `canCommit()` is `false`. |
| `discard(): void` | Discards the changes of the edited condition. |

### Properties

None besides the inputs.

### Query builder header

`igx-query-builder-header` (`IgxQueryBuilderHeaderComponent`) is projected into the query builder and shows a title and any projected content.

| Name | Kind | Type | Default | Description |
|---|---|---|---|---|
| `title` | Input | `string` | `undefined` | The title. Nothing is shown when it is not set. |
| `showLegend` | Input | `boolean` | `true` | **Deprecated** since 19.1.0. Has no effect; the legend is no longer shown. |
| `resourceStrings` | Input | `IQueryBuilderResourceStrings` | Current global resource strings | **Deprecated** since 19.1.0. Not used by the header. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-query-builder` | Component selector | The query builder. |
| `igx-query-builder-header` | Content of `igx-query-builder` | The header. |
| `igxQueryBuilderSearchValue` | `IgxQueryBuilderSearchValueContext`: `$implicit` (the search value holder, bind to `.value`), `selectedField`, `selectedCondition`, `defaultSearchValueTemplate` | Replaces the value editor of the edited condition. |
| `IGX_QUERY_BUILDER_DIRECTIVES` | Standalone import | Imports the query builder, the header and the search value directive. |

### Theming

Use the `query-builder-theme()` Sass function. It accepts `$background`, `$foreground`, `$accent-color`, the header colors (`$header-background`, `$header-foreground`, `$header-border`), the group colors (`$color-expression-group-and`, `$color-expression-group-or`), `$border-radius`, the sub-query colors (`$subquery-header-background`, `$subquery-border-color`, `$subquery-border-radius`), `$separator-color` and `$label-foreground`.

## Accessibility

### ARIA support

- The add button of a condition and the group (AND/OR) button use `aria-labelledby` that point to an icon `id` (`add-expression`, `change-group`).
- The selects, combo, pickers, chips, drop-downs and dialog bring their own ARIA support.
- All buttons are native `button` elements with `type="button"`.

### RTL support

The query builder follows the document direction. It has no RTL-specific behavior.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| No joins | Selecting fields from several entities in one query is not supported. Related entities are queried only through sub-queries. |
| Sub-queries are collapsed | A committed sub-query is shown only while its condition is in edit mode. |
| No condition selection | Selecting several conditions and context menu actions on them are not supported. Use drag and drop to group and ungroup. |
| Hard-coded "Where" label | The "Where" label of the query builder is not taken from the resource strings. |
| Duplicate ids | The `add-expression` and `change-group` ids are repeated for every condition and group. |

## References

- [Query builder documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/query-builder)
- [Query builder validation specification](query-builder-validation.specification.md)
