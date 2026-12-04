# Tree specification

- [Tree specification](#tree-specification)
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
    - [Selection](#selection)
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
| 1 | 2026-12-02 | Moved from the wiki (Tree-Specification) and updated to the current implementation (22.4.0) |

## Overview

The tree (`igx-tree`) shows a set of nodes (`igx-tree-node`) in a hierarchy. It lets the user navigate structured information, such as a site map or documentation topics, and is primarily a navigation component for nested data. The nodes are declared in the template, with or without data, and can contain any content, including links.

### Objectives

Provide a tree that renders nested nodes with expansion, activation, selection, keyboard navigation, links and load on demand, accessible to screen readers.

### Acceptance criteria

1. Nested nodes are rendered in a hierarchy that keeps the parent-child relationships.
2. Nodes can be expanded and collapsed, with an animation.
3. Disabled nodes do not support user interaction.
4. One node is active and is highlighted, for example the current location on a site map.
5. Selection modes:
    1. `None`: no selection through user input; selection through the API is still possible.
    2. `BiState`: each node has a checkbox and is either selected or not. Multiple nodes can be selected.
    3. `Cascading`: selecting a node selects its descendants; a node with some selected descendants is indeterminate.
6. Keyboard navigation supports all of the above.
7. Nodes can contain links (`<a>` elements).
8. All nodes have ARIA roles and can be read and traversed with screen readers.

## User stories

### End-user stories

As an end user, I want to:

- see the nodes in a clear hierarchy, so that I understand their relationships, can expand and collapse them and find the node I need;
- expand and collapse nodes, so that I see the information that matters to me;
- see an animation when nodes expand and collapse, so that their relationships are obvious;
- see which node is active, so that I understand what the rest of the screen shows;
- see whether all, some or none of the child nodes of a node are selected;
- select one or more nodes, so that I can act on all of them at once;
- select a parent node and all of its descendants at once (cascading selection);
- expand, collapse and select nodes with the mouse and the keyboard;
- see when a node is loading its children, for example from a remote source.

### Developer stories

As a developer, I want to:

- create a tree by declaring the node hierarchy, with full control over the content and the child nodes of each node;
- find nodes with the API;
- expand and collapse nodes from code;
- turn the selection on and off, and choose between bi-state and cascading selection;
- set the selection of nodes from code, also when the selection through user interaction is off;
- handle the selection, expansion and collapse of nodes, and cancel them;
- control the expand and collapse animation;
- update the tree by changing the data the nodes are declared from;
- load the child nodes on demand;
- render links in nodes with the right ARIA roles;
- disable nodes, so that they are ignored by user interaction;
- mark a node as active, and know when the user changes the active node;
- bind the expanded and selected states of a node to a data model;
- template the expand and collapse indicators;
- allow only one expanded branch per level (`singleBranchExpand`);
- expand and collapse nodes by clicking them (`toggleNodeOnClick`).

## Functionality

### End-user experience

- Each node shows an expand indicator when it has child nodes, a checkbox when the selection is enabled, and its content. The nodes are indented by level.
- Clicking the expand indicator toggles the node with an animation. When `toggleNodeOnClick` is set, clicking anywhere on the node (with the main mouse button) toggles it instead.
- Clicking a node focuses it and makes it active. The active, focused, selected and disabled nodes are styled differently.
- Collapsing a node hides its descendants. With `singleBranchExpand`, expanding a node collapses the other expanded nodes on the same level, its siblings and the nodes under other parents.
- A node with `loading` set shows a progress indicator in place of the expand indicator and does not render its child nodes.
- When the tree has a scrollbar, the focused node is scrolled into view after keyboard navigation and after expand and collapse animations, and the active node is scrolled into view on init and when the tree is resized.
- The node height follows `--ig-size`.

Design hand-off from the original specification ([Abstract](https://share.goabstract.com/6c6e6d3f-ead5-445e-b43e-75699027f324)):

- [Active node](https://i.ibb.co/TPKWNmF/Active.png)
- [Multiple selection](https://i.ibb.co/JHDK5cn/Multiple-Selection-of-Bottom-Two.png)
- [Cascading selection](https://i.ibb.co/ZhDY38G/Cascading-Selection-of-Papa-Johnes.png)
- [Load on demand](https://i.ibb.co/kJFgF6G/Load-on-Demand.png)

### Developer experience

Import `IGX_TREE_DIRECTIVES` (standalone) or `IgxTreeModule`. Declare the nodes from data or by hand; nest `igx-tree-node` elements for child nodes:

```html
<igx-tree selection="BiState" (nodeSelection)="onSelection($event)">
    @for (node of data; track node.id) {
        <igx-tree-node [data]="node" [(expanded)]="node.expanded" [(selected)]="node.selected">
            {{ node.text }}
            @for (child of node.children; track child.id) {
                <igx-tree-node [data]="child">
                    <a igxTreeNodeLink [href]="child.url">{{ child.text }}</a>
                </igx-tree-node>
            }
        </igx-tree-node>
    }
    <igx-tree-node [disabled]="true">This area is under construction.</igx-tree-node>
</igx-tree>
```

- Mark a link in a node with `igxTreeNodeLink`, so that the link gets the focus and the `treeitem` role instead of the node.
- Find nodes by their `data`, or with a custom comparer:

```typescript
const nodes = this.tree.findNodes(key, (key, node) => node.data.id === key);
```

- Load on demand: set `loading` on a node while its children are fetched, then render the child nodes and clear `loading`.
- Setting `expanded` changes the state without an animation and without the `nodeExpanding` and `nodeCollapsing` events; `expand()`, `collapse()` and `toggle()` play the animation and emit them.
- Setting `active` on a node makes it the active node, expands its ancestors and scrolls it into view.
- Template the expand indicator with `igxTreeExpandIndicator`; the template context `$implicit` is the expanded state:

```html
<igx-tree>
    <ng-template igxTreeExpandIndicator let-expanded>
        <igx-icon>{{ expanded ? 'close_fullscreen' : 'open_in_full' }}</igx-icon>
    </ng-template>
    ...
</igx-tree>
```

### Selection

- `selection` is `None` by default: no checkboxes are shown, and nodes can be selected only through the API (`selected`). Changing `selection` clears the selection.
- In `BiState` and `Cascading` modes, the user selects nodes only through the checkboxes, or with `Space`. `Shift` + click on a checkbox, or `Shift` + `Space`, adds the nodes between the last selected node and the target node to the selection (only the target node when nothing is selected).
- In `Cascading` mode, selecting a node selects its descendants, a parent with all its children selected is selected, and a parent with some selected children is indeterminate.
- `nodeSelection` is emitted before a selection made by the user is applied and can be canceled. Selection through the API (`selected`, `deselectAll`) does not emit it. `selectedChange` is emitted for every node whose selected state changes.

### Localization

- Resource strings (`ITreeResourceStrings`): `igx_expand` ("Expand") and `igx_collapse` ("Collapse"), used as the `aria-label` of the default expand indicator. Set them per node with `resourceStrings`, or globally; the nodes update when the global resource strings change.

### Keyboard navigation

Once a node is focused, it (or its link) is the only tab stop of the tree; before that, every enabled node without a link is a tab stop. The keys act on the focused node. Disabled nodes and the descendants of collapsed nodes are skipped. The first and last nodes are the first and last visible nodes, without expanding or collapsing any node. All keys below except `Tab` and `Enter` prevent the browser default. A held key repeats its action one tick after each repeated keydown. The tree handles only the modifier combinations listed below; other keys pressed with `Alt`, `Ctrl`, `Meta` or `Shift` (for example `Shift` + `ArrowDown` or `Ctrl` + `Space`) are not handled and keep their default action.

| Keys | Description |
|---|---|
| `Tab` / `Shift` + `Tab` | Moves the focus into the tree, on the focused node, and out of it. |
| `ArrowDown` / `ArrowUp` | Focuses and activates the next / previous visible node. Does nothing on the last / first node. |
| `Ctrl` + `ArrowDown` / `Ctrl` + `ArrowUp` | Focuses the next / previous visible node without activating it. |
| `Home` / `End` | Focuses and activates the first / last visible node. |
| `ArrowRight` | On a collapsed node with children, expands and activates it. On an expanded node, focuses and activates its first enabled child. |
| `ArrowLeft` | On an expanded node with children, collapses and activates it. Otherwise focuses and activates its parent, unless the parent is disabled. |
| `*`, `Shift` + `*` | Expands the focused node and its enabled siblings. `*` takes `Shift` on most keyboards, but not on the numeric keypad. |
| `Space` | When the selection is enabled, toggles the selection of the focused node and activates it. |
| `Shift` + `Space` | When the selection is enabled, adds the nodes between the last selected node and the focused node to the selection, and activates the focused node. |
| `Enter` | Activates the focused node. The default action, for example following a link, is not prevented. |

## API

### Inputs

`IgxTreeComponent` (`igx-tree`)

| Name | Type | Default | Description |
|---|---|---|---|
| `selection` | `IgxTreeSelectionType` (`'None' \| 'BiState' \| 'Cascading'`) | `'None'` | The selection mode. Changing it clears the selection. |
| `singleBranchExpand` | `boolean` | `false` | Whether expanding a node collapses the other expanded nodes on the same level. |
| `toggleNodeOnClick` | `boolean` | `false` | Whether clicking a node toggles its expanded state. |
| `animationSettings` | `ToggleAnimationSettings` | `{ openAnimation: growVerIn, closeAnimation: growVerOut }` | The animations of expanding and collapsing nodes. |

`IgxTreeNodeComponent<T>` (`igx-tree-node`)

| Name | Type | Default | Description |
|---|---|---|---|
| `data` | `T` | `undefined` | The data entry the node represents. Used by `findNodes`. |
| `expanded` | `boolean` | `false` | Whether the node is expanded. Setting it does not animate. Supports two-way binding with `expandedChange`. |
| `selected` | `boolean` | `false` | Whether the node is selected. Supports two-way binding with `selectedChange`. |
| `disabled` | `boolean` | `false` | Whether the node is disabled for user interaction. |
| `active` | `boolean` | `false` | Setting it to `true` makes the node the active node of the tree. |
| `loading` | `boolean` | `false` | Whether the node is loading its children. A loading node shows a progress indicator and does not render its children. |
| `resourceStrings` | `ITreeResourceStrings` | The current resource strings | Resource strings for the node. |

`IgxTreeNodeLinkDirective` (`[igxTreeNodeLink]`)

| Name | Type | Default | Description |
|---|---|---|---|
| `igxTreeNodeLink` | `IgxTreeNode<any>` | `undefined` | The node the link belongs to. Needed only when the link is rendered through a template outside the node, see [Assumptions and limitations](#assumptions-and-limitations). |

### Outputs

`IgxTreeComponent`

| Name | Type | Description |
|---|---|---|
| `nodeSelection` | `EventEmitter<ITreeNodeSelectionEvent>` | Emitted before a selection change made by the user is applied. Arguments: `owner`, `oldSelection`, `newSelection`, `added`, `removed`, `event`, `cancel`. Cancelable. |
| `nodeExpanding` | `EventEmitter<ITreeNodeTogglingEventArgs>` | Emitted when a node starts expanding through the UI or `expand()`. Arguments: `owner`, `node`, `cancel`. Cancelable. |
| `nodeExpanded` | `EventEmitter<ITreeNodeToggledEventArgs>` | Emitted when the expand animation of a node ends. Arguments: `owner`, `node`. |
| `nodeCollapsing` | `EventEmitter<ITreeNodeTogglingEventArgs>` | Emitted when a node starts collapsing through the UI or `collapse()`. Cancelable. |
| `nodeCollapsed` | `EventEmitter<ITreeNodeToggledEventArgs>` | Emitted when the collapse animation of a node ends. |
| `activeNodeChanged` | `EventEmitter<IgxTreeNode<any>>` | Emitted when the active node changes. |

`IgxTreeNodeComponent<T>`

| Name | Type | Description |
|---|---|---|
| `expandedChange` | `EventEmitter<boolean>` | Emitted when the expanded state of the node changes. |
| `selectedChange` | `EventEmitter<boolean>` | Emitted when the selected state of the node changes. |

### Methods

`IgxTreeComponent`

| Signature | Description |
|---|---|
| `findNodes(searchTerm: any, comparer?: IgxTreeSearchResolver): IgxTreeNodeComponent<any>[] \| null` | Returns the nodes that match the search term: by default the nodes whose `data` equals it, or the nodes for which `comparer` returns `true`. Returns `null` when no node matches. |
| `expandAll(nodes?: IgxTreeNode<any>[]): void` | Expands the given nodes, or all nodes, without animation. |
| `collapseAll(nodes?: IgxTreeNode<any>[]): void` | Collapses the given nodes, or all nodes, without animation. |
| `deselectAll(nodes?: IgxTreeNodeComponent<any>[]): void` | Deselects the given nodes, or all nodes. Does not emit `nodeSelection`. |

`IgxTreeNodeComponent<T>`

| Signature | Description |
|---|---|
| `expand(): void` | Expands the node with an animation. Emits `nodeExpanding` and `nodeExpanded`. |
| `collapse(): void` | Collapses the node with an animation. Emits `nodeCollapsing` and `nodeCollapsed`. |
| `toggle(): void` | Expands or collapses the node with an animation. |

### Properties

`IgxTreeComponent`

| Name | Type | Description |
|---|---|---|
| `rootNodes` | `IgxTreeNodeComponent<any>[]` | The nodes on the root level (read-only). |
| `expandIndicator` | `TemplateRef<any>` | The `igxTreeExpandIndicator` template, if any. |

`IgxTreeNodeComponent<T>`

| Name | Type | Description |
|---|---|---|
| `tree` | `IgxTree` | The tree the node belongs to. |
| `parentNode` | `IgxTreeNode<any> \| null` | The parent node, or `null` for a root node. |
| `children` | `IgxTreeNode<any>[]` | The direct child nodes, or `null` when there are none (read-only). |
| `path` | `IgxTreeNode<any>[]` | The nodes from the root to this node, inclusive (read-only). |
| `level` | `number` | The depth of the node: `0` for root nodes (read-only). |

`IgxTreeNodeLinkDirective`

| Name | Type | Description |
|---|---|---|
| `elementRef` | `ElementRef` | The link element. |
| `role` | `string` | The `role` of the link, `treeitem`. |

Exported types: `IgxTreeSelectionType`, `IgxTree`, `IgxTreeNode`, `IgxTreeSearchResolver`, `ITreeNodeSelectionEvent`, `ITreeNodeTogglingEventArgs`, `ITreeNodeToggledEventArgs`, `ITreeNodeEditingEvent`, `ITreeNodeEditedEvent`, `IGX_TREE_DIRECTIVES`, `IgxTreeModule`.

### Templates and directives

| Name | Context | Description |
|---|---|---|
| `igx-tree-node` | None | A node. Nested `igx-tree-node` elements are its child nodes; other content is the node content. |
| `[igxTreeNodeLink]` | None | Marks a link in a node, so that it takes the focus and the `treeitem` role. |
| `ng-template[igxTreeExpandIndicator]` | `$implicit`: `boolean` (expanded) | The expand indicator of the nodes that have children. |

### Theming

The tree is styled with the `tree-theme()` Sass function (node background and foreground in the default, hover, active, selected, focused and disabled states). The node size follows `--ig-size`. Node content opts out of the global typography classes.

## Accessibility

### ARIA support

- The node container of the tree has `role="tree"`. Add `aria-labelledby` when a heading labels the tree.
- A node without an `igxTreeNodeLink` has `role="treeitem"`. A node with an `igxTreeNodeLink` has `role="none"`, and the link has `role="treeitem"`.
- The child nodes of an expanded node are in a container with `role="group"`.
- The focused node (or its link) has `tabindex="0"`; the other nodes and disabled nodes have `tabindex="-1"`. Before any node is focused, every enabled node without a link has `tabindex="0"`; a node with a link and the link have `tabindex="-1"`. The node checkbox is not focusable.
- The default expand indicator has an `aria-label` of "Expand" or "Collapse" from the resource strings. The level indentation is `aria-hidden`.

### RTL support

The nodes follow the document direction. In an RTL context, the icons in the node header, such as the expand indicator, are mirrored.

## Assumptions and limitations

| Assumption or limitation | Notes |
|---|---|
| Nodes cannot be created recursively through a template. | An Angular limitation ([angular/angular#14842](https://github.com/angular/angular/issues/14842)). Declare every level of nodes; for deep, homogeneous hierarchical data use the tree grid. |
| A link rendered through an `ng-template` outside its node is not detected. | Pass the node to the directive: `<a [igxTreeNodeLink]="parentNode">`. |
| Tabbing into a scrollable tree in Firefox first focuses the tree element. | Default Firefox behavior for scrollable elements. |
| The nodes do not render `aria-expanded` or `aria-selected`. | The expanded state is conveyed by the expand indicator `aria-label`. |
| Dragging nodes to reorder them is not supported. | |

## References

- [Tree documentation](https://www.infragistics.com/products/ignite-ui-angular/angular/components/tree)
- [WAI-ARIA tree view pattern](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/)
- [IgxTree issue #7475](https://github.com/IgniteUI/igniteui-angular/issues/7475)
- [README](README.md)
