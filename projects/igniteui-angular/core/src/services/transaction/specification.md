# Transaction service specification

- [Transaction service specification](#transaction-service-specification)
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
    - [Transaction states](#transaction-states)
    - [Pending transactions](#pending-transactions)
    - [Hierarchical transactions](#hierarchical-transactions)
    - [Localization](#localization)
    - [Keyboard navigation](#keyboard-navigation)
  - [API](#api)
    - [Properties](#properties)
    - [Methods](#methods)
    - [Events](#events)
    - [Types](#types)
    - [Factories](#factories)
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
| 1 | 2026-12-03 | Moved from the wiki (Transaction-specification) and updated to the current implementation (22.4.0) |

## Overview

The transaction service is a middleware between a component and its data source. While it is plugged in, it collects the changes (transactions) made in the component without applying them to the data source. The changes can be read, undone and redone, and later applied to the data source (committed) or discarded. The grids use it for batch editing and, through pending transactions, for row editing.

The implementations are:

- `IgxBaseTransactionService` - keeps only pending transactions. It has no transaction log and no undo or redo. The grids use it when `batchEditing` is `false`.
- `IgxTransactionService` - keeps a transaction log, an aggregated state per record, and undo and redo stacks. The grids use it when `batchEditing` is `true`.
- `IgxHierarchicalTransactionService` - extends `IgxTransactionService` for hierarchical data (the tree grid). It is marked experimental.
- `IgxFlatTransactionFactory` and `IgxHierarchicalTransactionFactory` - root-provided services that create the right implementation.

### Objectives

- Collect changes to records without changing the data source.
- Give the aggregated state of each changed record and of the whole data.
- Undo and redo changes.
- Apply all changes, or the changes of one record, to the data source, or discard them.
- Group several changes into one pending transaction that is committed or discarded as a whole.

### Acceptance criteria

1. `add()` records a transaction and updates the aggregated state of the record.
2. `getTransactionLog()` returns all transactions in the order they were added, or the transactions of one record.
3. `getAggregatedChanges()`, `getState()` and `getAggregatedValue()` return the aggregated changes.
4. `undo()` and `redo()` revert and reapply the last change; `canUndo` and `canRedo` tell whether they can run.
5. `commit()` applies the changes to the data and clears them; `clear()` discards them.
6. Transactions added between `startPending()` and `endPending()` are kept out of the log, and `endPending(true)` adds them to the log as one undo step.
7. `onStateUpdate` is emitted when the state changes.

## User stories

### End-user stories

None. The transaction service is a service. End users interact with the components that use it, such as a grid with batch editing.

### Developer stories

1. As a developer, I want to enable transactions for a component, so that changes are not applied to the data source at once.
2. As a developer, I want to get all transactions (the transaction log).
3. As a developer, I want to get the state of the data with all transactions in the log applied.
4. As a developer, I want to update the data source with all transactions in the log.
5. As a developer, I want to undo the last change and redo a change that was undone.
6. As a developer, I want to discard all transactions in the log, or the transactions of one record.
7. As a developer, I want to start adding pending transactions, and then commit or discard all of them together.
8. As a developer, I want to be notified when the transaction state changes.

## Functionality

### End-user experience

None. The service has no user interface.

### Developer experience

A grid creates its transaction service through `IgxFlatTransactionFactory` (or `IgxHierarchicalTransactionFactory` for the tree grid) based on `batchEditing`, and exposes it as `transactions`. A component can also inject a service through the `IgxGridTransaction` token, or create one directly.

```typescript
const transactions = new IgxTransactionService<Transaction, State>();

transactions.add({ id: 1, type: TransactionType.UPDATE, newValue: { name: 'New' } }, data[0]);
transactions.add({ id: 4, type: TransactionType.ADD, newValue: { id: 4, name: 'Added' } });

transactions.getAggregatedChanges(true); // the changed records
transactions.undo();
transactions.redo();
transactions.commit(data); // applies the changes to data and clears them
```

Each transaction has an `id` (the record id), a `type` (`ADD`, `UPDATE` or `DELETE`) and a `newValue`. `recordRef` is the original record in the data source.

### Transaction states

The service keeps one aggregated state per record id. Adding a transaction changes the state as follows:

- `ADD` - `recordRef` is not needed. The state gets type `ADD`. Adding an `ADD` transaction for an id that already has a state throws an error.
- `UPDATE` - the first transaction for an id needs `recordRef`; otherwise an error is thrown. The state gets type `UPDATE`. An update of an `ADD` state merges the new value into it and keeps type `ADD`. An update of an `UPDATE` state merges the new value and keeps type `UPDATE`. Values equal to the ones in `recordRef` are removed from the state, and a state with no changes left is removed. An update of a `DELETE` state throws an error.
- `DELETE` - the first transaction for an id needs `recordRef`; otherwise an error is thrown. The state gets type `DELETE`. Deleting an `ADD` state removes the state. Deleting an `UPDATE` state changes its type to `DELETE`. Deleting a `DELETE` state throws an error.

```mermaid
stateDiagram-v2
    [*] --> ADD: ADD
    [*] --> UPDATE: UPDATE (needs recordRef)
    [*] --> DELETE: DELETE (needs recordRef)
    ADD --> ADD: UPDATE (merged)
    ADD --> [*]: DELETE (state removed)
    UPDATE --> UPDATE: UPDATE (merged)
    UPDATE --> [*]: UPDATE (no changes left)
    UPDATE --> DELETE: DELETE
```

An `ADD` for an id that already has a state, and an `UPDATE` or `DELETE` of a `DELETE` state, throw an error.

`commit(data, id?)` applies the states to `data`: an `ADD` state pushes its value, a `DELETE` state removes the record that equals `recordRef`, and an `UPDATE` state replaces that record with `recordRef` merged with the changes. Then the committed transactions are cleared.

Values are copied with `cloneStrategy` (by default `DefaultDataCloneStrategy`) when a state is created, when an update is merged into an `ADD` state, and when the changes are merged into `recordRef` (`mergeChanges`). An update of an `UPDATE` state is merged into the existing state value without a copy.

### Pending transactions

After `startPending()`, `add()` puts transactions in a separate pending state and list; they are not added to the log or the undo stack, and `onStateUpdate` is not emitted. A pending `UPDATE` or `DELETE` does not need `recordRef`. `getState(id, true)` returns the pending state, and `getAggregatedValue()` includes the pending changes.

`endPending(commit)` ends the pending mode and clears the pending states. When `commit` is `true`, `IgxTransactionService` first adds all pending transactions to the log as one undo step and emits `onStateUpdate` with origin `END`.

`IgxBaseTransactionService` records transactions only while pending. Its `enabled` is `true` only between `startPending()` and `endPending()`; `endPending(true)` does not keep the changes, and `commit()`, `undo()` and `redo()` do nothing.

### Hierarchical transactions

`IgxHierarchicalTransactionService` transactions can have a `path`, the ids of the parent records. When a `DELETE` transaction with a `path` is added for a record, the `ADD` states of its child records are removed and their `UPDATE` states become `DELETE` states. `commit(data, primaryKey, childDataKey, id?)` applies the changes to hierarchical data, where `childDataKey` is the key of the child collection. `getAggregatedChanges()` removes array values (child collections) from the returned values.

### Localization

None. The service has no resource strings. The error messages are not localized.

### Keyboard navigation

None. The service has no user interface.

## API

### Properties

`TransactionService<T, S>` (implemented by all services):

| Name | Type | Description |
|---|---|---|
| `enabled` | `boolean` | Whether transactions are enabled. `true` for `IgxTransactionService`; for `IgxBaseTransactionService`, `true` only while pending. Read-only. |
| `canUndo` | `boolean` | Whether the undo stack has changes. Always `false` for `IgxBaseTransactionService`. |
| `canRedo` | `boolean` | Whether the redo stack has changes. Always `false` for `IgxBaseTransactionService`. |
| `cloneStrategy` | `IDataCloneStrategy` | The strategy used to copy values. Default `DefaultDataCloneStrategy`. Setting a falsy value is ignored. |

### Methods

`TransactionService<T, S>`:

| Signature | Description |
|---|---|
| `add(transaction: T, recordRef?: any): void` | Adds a transaction. `recordRef` is the original record. Throws for the invalid cases in [Transaction states](#transaction-states). |
| `getTransactionLog(id?: any): T[]` | Returns all transactions in the order they were added, or only those for `id`. Pending transactions are not included. |
| `undo(): void` | Reverts the last change (one transaction, or all transactions of one `endPending(true)`). |
| `redo(): void` | Reapplies the last undone change. Adding a transaction clears the redo stack. |
| `getAggregatedChanges(mergeChanges: boolean): T[]` | Returns one transaction per changed record with its aggregated state. When `mergeChanges` is `true`, the changes are merged into `recordRef`. |
| `getState(id: any, pending?: boolean): S` | Returns the state of the record, or the pending state when `pending` is `true` (default `false`). |
| `getAggregatedValue(id: any, mergeChanges: boolean): any` | Returns the value of the record with all changes, including pending ones, or `null` when the record has no changes. When `mergeChanges` is `true`, the changes are merged into `recordRef`. |
| `commit(data: any[], id?: any): void` | Applies the changes, or the changes for `id`, to `data`, then clears them. |
| `clear(id?: any): void` | Removes all transactions, or the transactions for `id`, from the log, the states and the undo stack, and clears the redo stack. |
| `startPending(): void` | Starts pending mode. |
| `endPending(commit: boolean): void` | Ends pending mode. When `commit` is `true`, adds the pending transactions to the log as one change. |

`HierarchicalTransactionService<T, S>` adds an overload:

| Signature | Description |
|---|---|
| `commit(data: any[], primaryKey: any, childDataKey: any, id?: any): void` | Applies the changes, or the changes for `id`, to hierarchical data, then clears them. |

### Events

| Name | Type | Description |
|---|---|---|
| `onStateUpdate` | `EventEmitter<StateUpdateEvent>` | Emitted when the state changes. `origin` is `ADD` (a transaction is added outside pending mode), `UNDO`, `REDO`, `CLEAR` (`clear()` or `commit()`), or `END` (`endPending(true)`). `actions` holds the affected transactions with their `recordRef`. `IgxBaseTransactionService` never emits it. |

### Types

| Name | Description |
|---|---|
| `TransactionType` | `ADD = 'add'`, `DELETE = 'delete'`, `UPDATE = 'update'`. |
| `TransactionEventOrigin` | `UNDO = 'undo'`, `REDO = 'redo'`, `CLEAR = 'clear'`, `ADD = 'add'`, `END = 'endPending'`. |
| `Transaction` | `id`, `type`, `newValue`. |
| `State` | `value`, `recordRef`, `type`. |
| `Action<T>` | `transaction`, `recordRef`. |
| `StateUpdateEvent` | `origin`, `actions`. |
| `HierarchicalTransaction`, `HierarchicalState` | `Transaction` and `State` with `path`. Marked experimental. |

### Factories

| Signature | Description |
|---|---|
| `IgxFlatTransactionFactory.create(type: TRANSACTION_TYPE): TransactionService<Transaction, State>` | Returns an `IgxTransactionService` for `TRANSACTION_TYPE.Base`, otherwise an `IgxBaseTransactionService`. |
| `IgxHierarchicalTransactionFactory.create(type: TRANSACTION_TYPE): HierarchicalTransactionService<HierarchicalTransaction, HierarchicalState>` | Returns an `IgxHierarchicalTransactionService` for `TRANSACTION_TYPE.Base`, otherwise an `IgxBaseTransactionService`. |

`TRANSACTION_TYPE` is a `const enum` with `None` and `Base`.

### Templates and directives

None.

### Theming

None.

## Accessibility

### ARIA support

None. The service has no user interface.

### RTL support

None. The service has no user interface.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Record matching on commit | `commit()` finds the record to update or delete by comparing its JSON with the JSON of `recordRef`. A record that changed after the transaction was added is not found. |
| Added records | `commit()` appends added records to the end of `data`. |
| No log in the base service | `IgxBaseTransactionService` keeps only pending changes and has no undo, redo or commit. |
| Experimental hierarchical service | `IgxHierarchicalTransactionService`, `HierarchicalTransaction` and `HierarchicalState` are marked experimental. |

## References

- [Transaction service documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/transaction)
- [Grid batch editing documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/grid/batch-editing)
