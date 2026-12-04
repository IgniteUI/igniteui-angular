# Query builder validation specification

- [Query builder validation specification](#query-builder-validation-specification)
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
    - [Validation rules](#validation-rules)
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
| 1 | 2026-12-02 | Moved from the wiki (Query-Builder-Validation-Specification) and updated to the current implementation (22.4.0) |

## Overview

This specification describes how `igx-query-builder` validates the condition that the user edits, and how a developer checks and commits the current state. It extends the [Query builder specification](specification.md).

A condition is valid when it has a field, an operator and a value that the operator needs. The query builder does not let the user commit an invalid condition, and exposes `canCommit()`, `commit()` and `discard()` so that the host, for example a dialog, can apply or cancel the user's changes.

### Objectives

- Prevent committing incomplete conditions.
- Let the developer check whether the current state is valid and commit or discard it through the API.
- Let the developer add custom validation through the search value template.

### Acceptance criteria

1. The commit button of the edited condition is disabled while the condition is not valid.
2. `canCommit()` returns whether the current state, including any edited sub-query, can be committed.
3. `commit()` commits a valid state and throws an error for an invalid one.
4. `discard()` cancels the changes of the edited condition.

## User stories

### End-user stories

- As an end user, I want to be prevented from committing a condition that has no field, operator or value, so that the query stays valid.

### Developer stories

- As a developer, I want to know whether the query builder state can be committed, so that I can enable or disable my own "Apply" button.
- As a developer, I want to commit or discard the user's changes from code.
- As a developer, I want to use my own value editor with its own validation for some fields and operators.

## Functionality

### End-user experience

- While a condition is edited, its commit button is disabled until the condition is valid.
- The value editor is disabled until a field and an operator are selected, and stays disabled for unary operators and for sub-query operators.
- The value editor matches the field data type: a `number` input for `number` fields, a date picker, a time picker or a date-time editor for `date`, `time` and `dateTime` fields, and a text input otherwise.

### Developer experience

```ts
public apply(): void {
    if (this.queryBuilder.canCommit()) {
        this.queryBuilder.commit();
        this.applyFilter(this.queryBuilder.expressionTree);
    }
}

public cancel(): void {
    this.queryBuilder.discard();
}
```

Custom validation in the value editor. The template binds to the search value holder (`$implicit`) and can use native validation attributes:

```html
<igx-query-builder [entities]="entities">
    <ng-template igxQueryBuilderSearchValue
                 let-searchValue
                 let-selectedField="selectedField"
                 let-defaultSearchValueTemplate="defaultSearchValueTemplate">
        @if (selectedField?.field === 'Name') {
            <input type="text" required minlength="3" [(ngModel)]="searchValue.value" />
        } @else {
            <ng-container *ngTemplateOutlet="defaultSearchValueTemplate"></ng-container>
        }
    </ng-template>
</igx-query-builder>
```

### Validation rules

An edited condition can be committed when it has a field and an operator, and one of the following is true:

- The operator is unary (for example "Empty" or "Today").
- The operator is not a sub-query operator and the value is set: a non-empty, truthy value, or a non-empty array.
- The operator is a sub-query operator ("In" or "Not In"), the sub-query has an expression tree and a return field is selected.

The current state can be committed (`canCommit()`) when return fields are selected and:

- no condition is edited, or
- the edited condition is empty (no field selected), or
- the edited condition is valid.

When a sub-query is being edited, its own state must also be valid.

`commit()` commits the edited condition. An empty edited condition is removed. When a sub-query is being edited, it is committed first. `commit()` does not emit `expressionTreeChange`.

### Localization

None. Validation shows no messages.

### Keyboard navigation

None. The commit button is skipped by `Tab` while it is disabled.

## API

### Inputs

None.

### Outputs

None.

### Methods

| Signature | Description |
|---|---|
| `canCommit(): boolean` | Returns whether the current state can be committed (see [Validation rules](#validation-rules)). |
| `commit(): void` | Commits the current state. Throws `Error` when `canCommit()` is `false`. |
| `discard(): void` | Discards the changes of the edited condition. |

### Properties

None.

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igxQueryBuilderSearchValue` | `$implicit`, `selectedField`, `selectedCondition`, `defaultSearchValueTemplate` | A custom value editor. The query builder does not read the validity of the controls in it. |

### Theming

None. Validation adds no styles.

## Accessibility

### ARIA support

The commit button is a native `button` and is `disabled` while the condition is not valid.

### RTL support

None.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| No field validators | `FieldType` has no validators. Values are not checked against minimum, maximum, length or pattern rules. |
| No error messages or styles | Invalid conditions are indicated only by the disabled commit button. |
| Template validation | Validation attributes in an `igxQueryBuilderSearchValue` template do not affect `canCommit()` or the commit button. |
| Falsy values | A value of `0` is treated as empty, so a condition such as "Equals 0" cannot be committed. |

## References

- [Query builder specification](specification.md)
