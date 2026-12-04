# Grid validation specification

- [Grid validation specification](#grid-validation-specification)
  - [Revision history](#revision-history)
  - [Overview](#overview)
    - [Objectives](#objectives)
    - [Acceptance criteria](#acceptance-criteria)
  - [User stories](#user-stories)
    - [End-user stories](#end-user-stories)
    - [Developer stories](#developer-stories)
  - [Functionality](#functionality)
    - [End-user experience](#end-user-experience)
    - [Validation state](#validation-state)
    - [Integration with editing](#integration-with-editing)
    - [Grid types](#grid-types)
    - [Developer experience](#developer-experience)
    - [Localization](#localization)
    - [Keyboard navigation](#keyboard-navigation)
  - [API](#api)
    - [Inputs](#inputs)
    - [Outputs](#outputs)
    - [Methods](#methods)
    - [Properties](#properties)
    - [Types](#types)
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
| 1 | 2026-12-04 | Moved from the wiki (Grid-Validation-Specification) and updated to the current implementation (22.4.0) |

## Overview

Grid validation checks the values the user enters while editing cells and rows. It uses Angular reactive forms: each edited record gets a `FormGroup` with a `FormControl` per column, and the validators of the column are added to its control. Invalid cells are marked with an error icon and styles, and a tooltip shows the error messages. The developer can read the invalid records and stop editing from ending while a value is invalid.

### Objectives

- Validate the cell values while editing, with Angular's built-in and custom validators.
- Let the developer customize the form group of the edited record and the error messages.
- Show which cells are invalid and why.
- Let the developer prevent invalid values from being committed.

### Acceptance criteria

1. The `required`, `min`, `max`, `email`, `minlength`, `maxlength` and `pattern` attributes on `igx-column` validate the cells of the column.
2. Custom validator directives that provide `NG_VALIDATORS` on `igx-column` validate the cells of the column.
3. The form group of an edited record is emitted with `formGroupCreated` so that validators can be added to it.
4. An invalid cell that the user has touched has the `igx-grid__td--invalid` class, an error icon and an error tooltip.
5. `cellEdit` and `rowEdit` receive a `valid` argument and can be canceled to keep editing.
6. `validationStatusChange` is emitted when the grid changes from valid to invalid or back.
7. `validation.getInvalid()` returns the invalid records.

## User stories

### End-user stories

- As an end user, I want to see a descriptive message when I enter an invalid value, so that I can fix it.
- As an end user, I want to keep the invalid indicator visible without the tooltip covering the grid content, when the application chooses so.

### Developer stories

- As a developer, I want to set Angular's validators on the columns declaratively, so that the related cells are validated on edit.
- As a developer, I want to use my own validator, so that I can validate by my business rules.
- As a developer, I want to customize the error messages.
- As a developer, I want to access the `FormGroup` used for validation, so that I can customize it.
- As a developer, I want to prevent the user from leaving edit mode while there are errors.
- As a developer, I want to get all invalid values before I commit them.
- As a developer, I want to choose whether validation runs on every change or on blur.
- As a developer, I want to choose whether the error tooltip opens when an invalid cell becomes active or only when the error icon is hovered.

## Functionality

### End-user experience

Design: [Validation message](https://www.figma.com/file/fmatez7lHAxkXHhybPIhIa/Validation-message?node-id=0%3A1)

An invalid cell shows an error icon and the invalid styles. The tooltip with the error messages opens:

- with `validationTooltipTrigger` set to `active` (default): when an invalid cell becomes active, when the active cell becomes invalid, and while the error icon is hovered;
- with `validationTooltipTrigger` set to `hover`: only while the error icon is hovered. The error icon and the invalid styles stay the same.

The default messages are built from the errors of the built-in validators (see [Localization](#localization)). A cell that is valid after it was edited has the `igx-grid__td--valid` class while it is in edit mode.

### Validation state

The grid keeps a `FormGroup` per record that was edited, in the validation service available as `grid.validation`. The form group is created the first time a cell or the row of the record is edited, in the UI or through the API (`updateCell`, `updateRow`, the row and cell `update` methods), and is kept after editing ends. Its controls are created with the grid `validationTrigger` as `updateOn`, so with `change` the value is validated as the user types and with `blur` when the editor loses the focus.

An invalid value is shown as an error only when its control is touched. Editing a cell through the UI touches its control. Values set through the API (`updateCell`, `updateRow`, the row and cell `update` methods) update the validation state but are not touched, so no error is shown until `validation.markAsTouched()` is called. All fields of a record added through the add row UI are touched when the record is added, so its errors are shown. A record added with `addRow()` has no validation state until it is edited. The cells of a deleted row (batch editing) are never shown as invalid.

When the validity of the whole grid changes, `validationStatusChange` is emitted with `status` `VALID` or `INVALID`.

### Integration with editing

- The `valid` argument of `cellEdit`, `cellEditDone`, `cellEditExit`, `rowEdit` and `rowAdd` tells whether the new value is valid. Cancel `cellEdit` or `rowEdit` when `valid` is `false` to keep the cell or the row in edit mode until the value is fixed.
- Invalid values are committed unless the developer cancels the commit. Use `validation.getInvalid()` to decide what to do with them, for example before committing the transactions.
- With batch editing, `undo()` and `redo()` of the transaction service update the validation state of the affected records. Undoing an added record or redoing a deleted one clears its state.
- When the data changes, the existing states are updated from the new data and the transactions. When the new data is unrelated, clear the transactions and the validation states with their `clear()` methods.

### Grid types

Validation is available in the grid, the tree grid and the hierarchical grid. In the hierarchical grid, each grid has its own validation service; set `validationTrigger` and `validationTooltipTrigger` on `igx-row-island` for the child grids. The pivot grid does not support editing, so it does not validate.

### Developer experience

Built-in validators on the columns:

```html
<igx-grid [data]="data" primaryKey="ID" [rowEditable]="true" validationTrigger="blur">
    <igx-column field="Name" required minlength="4"></igx-column>
    <igx-column field="Email" email></igx-column>
    <igx-column field="Age" dataType="number" [min]="18" [max]="99"></igx-column>
</igx-grid>
```

A custom validator directive:

```typescript
@Directive({
    selector: '[appForbiddenName]',
    providers: [{ provide: NG_VALIDATORS, useExisting: ForbiddenValidatorDirective, multi: true }]
})
export class ForbiddenValidatorDirective implements Validator {
    @Input('appForbiddenName')
    public forbiddenName = '';

    public validate(control: AbstractControl): ValidationErrors | null {
        return this.forbiddenName && new RegExp(this.forbiddenName, 'i').test(control.value)
            ? { forbiddenName: { value: control.value } }
            : null;
    }
}
```

```html
<igx-column field="Name" appForbiddenName="bob"></igx-column>
```

Validators on the form group:

```html
<igx-grid [data]="data" primaryKey="ID" (formGroupCreated)="onFormGroupCreated($event)"></igx-grid>
```

```typescript
public onFormGroupCreated(args: IGridFormGroupCreatedEventArgs) {
    args.formGroup.get('Name')?.addValidators(Validators.email);
}
```

A custom error message:

```html
<igx-column field="Name" appForbiddenName="bob">
    <ng-template igxCellValidationError let-cell="cell" let-defaultErr="defaultErrorTemplate">
        <ng-container *ngTemplateOutlet="defaultErr"></ng-container>
        @if (cell.validation?.errors?.['forbiddenName']) {
            <div>This name is forbidden.</div>
        }
    </ng-template>
</igx-column>
```

Keep invalid values out of the data:

```typescript
public onCellEdit(args: IGridEditEventArgs) {
    if (!args.valid) {
        args.cancel = true;
    }
}
```

### Localization

| Resource string | Default (EN) | Used for |
|---|---|---|
| `igx_grid_required_validation_error` | This field is required | `required` error |
| `igx_grid_min_length_validation_error` | Entry should be at least {0} character(s) long | `minlength` error; `{0}` is the required length |
| `igx_grid_max_length_validation_error` | Entry should be no more than {0} character(s) long | `maxlength` error; `{0}` is the required length |
| `igx_grid_min_validation_error` | A value of at least {0} should be entered | `min` error; `{0}` is the minimum |
| `igx_grid_max_validation_error` | A value no more than {0} should be entered | `max` error; `{0}` is the maximum |
| `igx_grid_email_validation_error` | A valid email address should be entered | `email` error |
| `igx_grid_pattern_validation_error` | Entry does not match the required pattern | `pattern` error |

### Keyboard navigation

Validation adds no keyboard interaction. With `validationTooltipTrigger` set to `active`, moving to an invalid cell with the keyboard opens its error tooltip.

## API

### Inputs

On `igx-grid`, `igx-tree-grid`, `igx-hierarchical-grid` and `igx-row-island`:

| Name | Type | Default | Description |
|---|---|---|---|
| `validationTrigger` | `GridValidationTrigger` | `'change'` | When the validators run: on each change or when the editor loses the focus. |
| `validationTooltipTrigger` | `GridValidationTooltipTrigger` | `'active'` | When the error tooltip of an invalid cell is shown. Does not affect when validation runs. |

On `igx-column`, through the validator directives:

| Name | Type | Default | Description |
|---|---|---|---|
| `required` | `boolean \| string` | `undefined` | Adds `Validators.required`. |
| `min` | `string \| number \| null` | `undefined` | Adds `Validators.min`. |
| `max` | `string \| number \| null` | `undefined` | Adds `Validators.max`. |
| `email` | `boolean \| string` | `undefined` | Adds `Validators.email`. |
| `minlength` | `string \| number \| null` | `undefined` | Adds `Validators.minLength`. |
| `maxlength` | `string \| number \| null` | `undefined` | Adds `Validators.maxLength`. |
| `pattern` | `string \| RegExp` | `undefined` | Adds `Validators.pattern`. |
| `errorTemplate` | `TemplateRef<IgxCellTemplateContext>` | `undefined` | Template of the error tooltip content. Also set with `igxCellValidationError`. |

### Outputs

| Name | Type | Description |
|---|---|---|
| `formGroupCreated` | `IGridFormGroupCreatedEventArgs` | When the form group of a record is created, before it is stored in the validation service. |
| `validationStatusChange` | `IGridValidationStatusEventArgs` | When the validity of the grid changes from valid to invalid or back. |

### Methods

On `grid.validation` (`IgxGridValidationService`):

| Signature | Description |
|---|---|
| `getInvalid(): IRecordValidationState[]` | Returns the states of the invalid records. |
| `markAsTouched(key: any, field?: string): void` | Marks the record with the specified key, or one of its fields, as touched, so that its errors are shown. |
| `clear(key?: any): void` | Clears the state of the record with the specified key, or of all records. |
| `isFieldInvalid(formGroup: FormGroup, fieldName: string): boolean` | Returns whether the field of the form group is invalid and touched. |
| `isFieldValidAfterEdit(formGroup: FormGroup, fieldName: string): boolean` | Returns whether the field of the form group is valid and dirty. |

### Properties

| Name | Type | Description |
|---|---|---|
| `validation` | `IgxGridValidationService` | Read-only. The validation service of the grid. |
| `validation.valid` | `boolean` | Read-only. Whether all records are valid. |

The cell and the row objects of the grid API have a `validation` property of type `IGridValidationState` with the `status` and the `errors` of the cell control or of the row form group.

### Types

| Name | Members | Description |
|---|---|---|
| `GridValidationTrigger` | `'change' \| 'blur'` | Values of `validationTrigger`. |
| `GridValidationTooltipTrigger` | `'active' \| 'hover'` | Values of `validationTooltipTrigger`. |
| `ValidationStatus` | `'VALID' \| 'INVALID'` | Validation status. |
| `IGridValidationState` | `status`, `errors` | Validation state of a cell or a row. |
| `IRecordValidationState` | `key`, `status`, `errors`, `fields` | Validation state of a record. |
| `IFieldValidationState` | `field`, `status`, `errors` | Validation state of a field of a record. |
| `IGridFormGroupCreatedEventArgs` | `formGroup`, `owner` | Arguments of `formGroupCreated`. |
| `IGridValidationStatusEventArgs` | `status`, `owner` | Arguments of `validationStatusChange`. |

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igxCellValidationError` | `IgxCellTemplateContext` (`cell`, `defaultErrorTemplate`) | Content of the error tooltip of the column cells. `defaultErrorTemplate` renders the default messages. |
| `igx-column[required]`, `igx-column[min]`, `igx-column[max]`, `igx-column[email]`, `igx-column[minlength]`, `igx-column[maxlength]`, `igx-column[pattern]` | None | Validator directives (`IgxColumnRequiredValidatorDirective` and others) that add Angular's built-in validators to the column. |

### Theming

The invalid cell is styled with `grid-theme()`; the cell has the `igx-grid__td--invalid` class and shows the `error` icon. The tooltip is styled with `tooltip-theme()`.

## Accessibility

### ARIA support

An invalid, touched cell, and the text and number editor of the cell while it is in edit mode, have:

- `aria-invalid="true"`;
- `aria-describedby` set to the id of the error tooltip (`<grid id>_<field>_<row index>_error`).

### RTL support

The error icon and the tooltip follow the direction of the document.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Errors are shown only for touched fields. | Call `validation.markAsTouched()` after updating values through the API to show their errors. |
| Invalid values are committed unless the commit is canceled. | Cancel `cellEdit` or `rowEdit` when `valid` is `false`. |
| The validation state is kept per record key. | Requires a `primaryKey` to match the records reliably; clear the states when the data is replaced. |
| The `updateOn` of a form control is taken from `validationTrigger` when the form group of the record is created. | Changing `validationTrigger` later does not change the existing form controls. |

## References

- [Grid README](../../grid/README.md)
- [Grid validation documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/validation)
- [Grid editing specification](editing.specification.md)
- [Add row specification](add-row.specification.md)
- [Columns specification](columns/specification.md)
- [Angular form validation](https://angular.dev/guide/forms/form-validation)
