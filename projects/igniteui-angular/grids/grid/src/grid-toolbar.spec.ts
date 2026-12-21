import { Component, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { TestBed, ComponentFixture } from '@angular/core/testing';
import { wait } from '../../../test-utils/ui-interactions.spec';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { IgxGridComponent } from './public_api';
import { GridFunctions } from "../../../test-utils/grid-functions.spec";
import { By } from "@angular/platform-browser";
import { AbsoluteScrollStrategy, GlobalPositionStrategy } from 'igniteui-angular/core';
import { IgxCsvExporterService, IgxExcelExporterService, IgxGridToolbarActionsComponent, IgxGridToolbarAdvancedFilteringComponent, IgxGridToolbarComponent, IgxGridToolbarExporterComponent, IgxGridToolbarHidingComponent, IgxGridToolbarPinningComponent, IgxGridToolbarTitleComponent } from 'igniteui-angular/grids/core';
import { ExportUtilities } from 'igniteui-angular/grids/core';
import { describe, it, expect, beforeEach, vi } from 'vitest';

const TOOLBAR_TAG = 'igx-grid-toolbar';
const TOOLBAR_TITLE_TAG = 'igx-grid-toolbar-title';
const TOOLBAR_ACTIONS_TAG = 'igx-grid-toolbar-actions';
const TOOLBAR_PINNING_TAG = 'igx-grid-toolbar-pinning';
const TOOLBAR_HIDING_TAG = 'igx-grid-toolbar-hiding';
const TOOLBAR_ADVANCED_FILTERING_TAG = 'igx-grid-toolbar-advanced-filtering';
const TOOLBAR_EXPORTER_TAG = 'igx-grid-toolbar-exporter';

const DATA = [
    { ProductID: 1, ProductName: 'Chai', InStock: true, UnitsInStock: 2760, OrderDate: new Date('2005-03-21') },
    { ProductID: 2, ProductName: 'Aniseed Syrup', InStock: false, UnitsInStock: 198, OrderDate: new Date('2008-01-15') },
    { ProductID: 3, ProductName: 'Chef Antons Cajun Seasoning', InStock: true, UnitsInStock: 52, OrderDate: new Date('2010-11-20') },
    { ProductID: 4, ProductName: 'Grandmas Boysenberry Spread', InStock: false, UnitsInStock: 0, OrderDate: new Date('2007-10-11') },
    { ProductID: 5, ProductName: 'Uncle Bobs Dried Pears', InStock: false, UnitsInStock: 0, OrderDate: new Date('2001-07-27') },
    { ProductID: 6, ProductName: 'Northwoods Cranberry Sauce', InStock: true, UnitsInStock: 1098, OrderDate: new Date('1990-05-17') },
    { ProductID: 7, ProductName: 'Queso Cabrales', InStock: false, UnitsInStock: 0, OrderDate: new Date('2005-03-03') },
    { ProductID: 8, ProductName: 'Tofu', InStock: true, UnitsInStock: 7898, OrderDate: new Date('2017-09-09') },
    { ProductID: 9, ProductName: 'Teatime Chocolate Biscuits', InStock: true, UnitsInStock: 6998, OrderDate: new Date('2025-12-25') },
    { ProductID: 10, ProductName: 'Chocolate', InStock: true, UnitsInStock: 20000, OrderDate: new Date('2018-03-01') }
];

describe('IgxGrid - Grid Toolbar #grid - ', () => {

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [
                NoopAnimationsModule,
                DefaultToolbarComponent,
                ToolbarActionsComponent
            ],
            providers: [
                IgxExcelExporterService,
                IgxCsvExporterService
            ]
        }).compileComponents();
    });

    describe('Basic Tests - ', () => {
        let fixture: ComponentFixture<DefaultToolbarComponent>;

        const $ = (selector: string) => fixture.debugElement.nativeElement.querySelector(selector) as HTMLElement;

        beforeEach(() => {
            fixture = TestBed.createComponent(DefaultToolbarComponent);
            fixture.detectChanges();
        });

        it('toolbar is rendered when declared between grid tags', () => {
            expect($(TOOLBAR_TAG)).toBeInstanceOf(HTMLElement);
        });

        it('toolbar can be conditionally rendered', () => {
            fixture.componentInstance.toolbarEnabled = false;
            fixture.detectChanges();
            expect($(TOOLBAR_TAG)).toBeNull();
        });

        it('toolbar title can be set through content projection', () => {
            const newTitle = '1234567890';
            fixture.componentInstance.toolbarTitle = newTitle;
            fixture.componentInstance.toolbarTitleEnabled = true;
            fixture.detectChanges();

            const titleEl = $(TOOLBAR_TITLE_TAG);
            expect(titleEl).toBeInstanceOf(HTMLElement);
            expect(titleEl.textContent).toMatch(newTitle);
        });

        it('default toolbar actions are rendered', () => {
            const actionsEl = $(TOOLBAR_ACTIONS_TAG);
            expect(actionsEl).toBeInstanceOf(HTMLElement);
        });

        it('toolbar actions can be set through content projection', () => {
            fixture.componentInstance.toolbarActionsEnabled = true;
            fixture.detectChanges();
            const actionsEl = $(TOOLBAR_ACTIONS_TAG);
            expect(actionsEl).toBeInstanceOf(HTMLElement);
            expect(actionsEl.textContent).toMatch('');
        });

        it('toolbar default content projection', () => {
            fixture.componentInstance.customContentEnabled = true;
            fixture.detectChanges();
            const contentEl = $('p');
            expect(contentEl.textContent).toMatch(fixture.componentInstance.customContent);
        });

        it('toolbar progress indicator prop', () => {
            fixture.componentInstance.showProgress = true;
            fixture.detectChanges();
            const barEl = $('igx-linear-bar');
            expect(barEl).toBeInstanceOf(HTMLElement);
        });
    });

    describe('Toolbar actions - ', () => {
        let fixture: ComponentFixture<ToolbarActionsComponent>;
        let instance: ToolbarActionsComponent;

        const $ = (selector: string) => fixture.debugElement.nativeElement.querySelector(selector) as HTMLElement;

        beforeEach(() => {
            fixture = TestBed.createComponent(ToolbarActionsComponent);
            fixture.detectChanges();
            instance = fixture.componentInstance;
        });

        it('the buttons type should be set to "button"', async () => {
            await wait();
            fixture.detectChanges();

            const pinningButtonType = $(TOOLBAR_PINNING_TAG).querySelector('button').getAttributeNode('type').value;
            const hidingButtonType = $(TOOLBAR_HIDING_TAG).querySelector('button').getAttributeNode('type').value;
            const advancedFilteringButtonType = $(TOOLBAR_ADVANCED_FILTERING_TAG).querySelector('button').getAttributeNode('type').value;
            const exporterButtonType = $(TOOLBAR_EXPORTER_TAG).querySelector('button').getAttributeNode('type').value;

            const expectedButtonType = 'button';

            expect(pinningButtonType).toBe(expectedButtonType);
            expect(hidingButtonType).toBe(expectedButtonType);
            expect(advancedFilteringButtonType).toBe(expectedButtonType);
            expect(exporterButtonType).toBe(expectedButtonType);
        });

        it('should name the hiding and pinning buttons by their tooltip and column count (#17852)', async () => {
            await wait();
            fixture.detectChanges();

            const hidingButton = $(TOOLBAR_HIDING_TAG).querySelector('button');
            const pinningButton = $(TOOLBAR_PINNING_TAG).querySelector('button');
            const strings = instance.grid.resourceStrings;

            expect(hidingButton.getAttribute('aria-label')).toBe(`${strings.igx_grid_toolbar_hiding_button_tooltip}, 0`);
            expect(pinningButton.getAttribute('aria-label')).toBe(`${strings.igx_grid_toolbar_pinning_button_tooltip}, 0`);
            expect(hidingButton.title).toBe(strings.igx_grid_toolbar_hiding_button_tooltip);
            expect(pinningButton.title).toBe(strings.igx_grid_toolbar_pinning_button_tooltip);

            instance.grid.getColumnByName('ProductID').hidden = true;
            instance.grid.getColumnByName('ProductName').hidden = true;
            instance.grid.getColumnByName('InStock').pinned = true;
            instance.grid.resourceStrings = {
                igx_grid_toolbar_hiding_button_tooltip: 'Custom hiding',
                igx_grid_toolbar_pinning_button_tooltip: 'Custom pinning'
            };
            fixture.detectChanges();

            expect(hidingButton.getAttribute('aria-label')).toBe('Custom hiding, 2');
            expect(pinningButton.getAttribute('aria-label')).toBe('Custom pinning, 1');
        });

        it('should name the hiding and pinning buttons by their buttonText when it is set (#17852)', async () => {
            await wait();
            fixture.detectChanges();

            const hidingButton = $(TOOLBAR_HIDING_TAG).querySelector('button');
            const pinningButton = $(TOOLBAR_PINNING_TAG).querySelector('button');
            const strings = instance.grid.resourceStrings;

            instance.hidingAction.buttonText = 'Columns';
            instance.pinningAction.buttonText = 'Pinned';
            fixture.detectChanges();

            expect(hidingButton.hasAttribute('aria-label')).toBe(false);
            expect(pinningButton.hasAttribute('aria-label')).toBe(false);
            expect(hidingButton.textContent).toContain('Columns');
            expect(pinningButton.textContent).toContain('Pinned');

            instance.hidingAction.buttonText = '   ';
            instance.pinningAction.buttonText = '   ';
            fixture.detectChanges();

            expect(hidingButton.getAttribute('aria-label')).toBe(`${strings.igx_grid_toolbar_hiding_button_tooltip}, 0`);
            expect(pinningButton.getAttribute('aria-label')).toBe(`${strings.igx_grid_toolbar_pinning_button_tooltip}, 0`);
        });

        it('toolbar exporter props', () => {
            const exporterButton = $(TOOLBAR_EXPORTER_TAG).querySelector('button');

            instance.exportCSV = false;
            instance.exportExcel = false;
            exporterButton.click();
            fixture.detectChanges();

            expect($('#excelEntry')).toBeNull();
            expect($('#csvEntry')).toBeNull();

            exporterButton.click();
            fixture.detectChanges();

            instance.exportCSV = true;
            instance.exportExcel = true;
            exporterButton.click();
            fixture.detectChanges();

            expect($('#excelEntry')).not.toBeNull();
            expect($('#csvEntry')).not.toBeNull();
        });

        it('toolbar exporter content projection', () => {
            expect($(TOOLBAR_EXPORTER_TAG).textContent).toMatch(instance.exporterText);
        });

        it('toolbar exporter dropdown entries', () => {
            $(TOOLBAR_EXPORTER_TAG).querySelector('button').click();
            fixture.detectChanges();

            expect($('igx-column-actions')).toBeInstanceOf(HTMLElement);
            expect($('#excelEntry').textContent).toMatch(instance.customExcelText);
            expect($('#csvEntry').textContent).toMatch(instance.customCSVText);
        });

        it('progress indicator should stop on canceling the export', () => {
            fixture.componentInstance.exportStartCancelled = true;
            fixture.detectChanges();
            $(TOOLBAR_EXPORTER_TAG).querySelector('button').click();
            fixture.detectChanges();
            $('#excelEntry').click();
            fixture.detectChanges();

            expect(instance.exporterAction.isExporting()).toBe(false);
            expect(instance.exporterAction.toolbar.showProgress).toBe(false);
        });

        it('toolbar exporter should include PDF option by default', () => {
            const exporterButton = $(TOOLBAR_EXPORTER_TAG).querySelector('button');
            exporterButton.click();
            fixture.detectChanges();

            expect($('#pdfEntry')).not.toBeNull();
        });

        it('toolbar exporter should hide PDF option when exportPDF is false', () => {
            instance.exportPDF = false;
            fixture.detectChanges();

            const exporterButton = $(TOOLBAR_EXPORTER_TAG).querySelector('button');
            exporterButton.click();
            fixture.detectChanges();

            expect($('#pdfEntry')).toBeNull();
        });

        it('toolbar exporter should show PDF option when exportPDF is true', () => {
            instance.exportPDF = true;
            fixture.detectChanges();

            const exporterButton = $(TOOLBAR_EXPORTER_TAG).querySelector('button');
            exporterButton.click();
            fixture.detectChanges();

            expect($('#pdfEntry')).not.toBeNull();
        });

        it('toolbar exporter should display custom PDF text', () => {
            const exporterButton = $(TOOLBAR_EXPORTER_TAG).querySelector('button');
            exporterButton.click();
            fixture.detectChanges();

            expect($('#pdfEntry').textContent).toMatch(instance.customPDFText);
        });

        it('toolbar exporter should export to PDF when clicked', () => {
            const exporterButton = $(TOOLBAR_EXPORTER_TAG).querySelector('button');
            exporterButton.click();
            fixture.detectChanges();

            vi.spyOn(instance.exporterAction, 'export');
            $('#pdfEntry').click();
            fixture.detectChanges();

            expect(instance.exporterAction.export).toHaveBeenCalledWith('pdf');
        });

        it('toolbar exporter should emit exportStarted event for PDF export', () => {
            let exportStartedFired = false;
            instance.exporterAction.exportStarted.subscribe(() => {
                exportStartedFired = true;
            });

            const exporterButton = $(TOOLBAR_EXPORTER_TAG).querySelector('button');
            exporterButton.click();
            fixture.detectChanges();

            vi.spyOn(ExportUtilities, 'saveBlobToFile').mockImplementation(() => {});
            $('#pdfEntry').click();
            fixture.detectChanges();

            expect(exportStartedFired).toBe(true);
        });

        it('toolbar exporter PDF export can be cancelled', () => {
            fixture.componentInstance.exportStartCancelled = true;
            fixture.detectChanges();

            const exporterButton = $(TOOLBAR_EXPORTER_TAG).querySelector('button');
            exporterButton.click();
            fixture.detectChanges();
            $('#pdfEntry').click();
            fixture.detectChanges();

            expect(instance.exporterAction.isExporting()).toBe(false);
            expect(instance.exporterAction.toolbar.showProgress).toBe(false);
        });

        it('Setting overlaySettings for each toolbar columns action', () => {
            const defaultSettings = instance.pinningAction.overlaySettings;
            const defaultFiltSettings = instance.advancedFiltAction.overlaySettings;
            const defaultExportSettings = instance.exporterAction.overlaySettings;

            instance.pinningAction.overlaySettings = instance.overlaySettings;
            instance.hidingAction.overlaySettings = instance.overlaySettings;
            fixture.detectChanges();

            expect(defaultSettings).not.toEqual(instance.pinningAction.overlaySettings);
            expect(defaultSettings).not.toEqual(instance.hidingAction.overlaySettings);
            expect(defaultFiltSettings).toEqual(instance.advancedFiltAction.overlaySettings);
            expect(defaultExportSettings).toEqual(instance.exporterAction.overlaySettings);

            instance.advancedFiltAction.overlaySettings = instance.overlaySettings;
            instance.exporterAction.overlaySettings = instance.overlaySettings;
            fixture.detectChanges();

            expect(defaultFiltSettings).not.toEqual(instance.advancedFiltAction.overlaySettings);
            expect(defaultExportSettings).not.toEqual(instance.exporterAction.overlaySettings);
        });

        it('should initialize input property columnsAreaMaxHeight properly', async () => {
            expect(instance.pinningAction.columnsAreaMaxHeight).toEqual('100%');

            instance.pinningAction.columnsAreaMaxHeight = '10px';
            fixture.detectChanges();

            expect(instance.pinningAction.columnsAreaMaxHeight).toEqual('10px');

            const pinningButton = GridFunctions.getColumnPinningButton(fixture);
            pinningButton.click();
            await wait();
            fixture.detectChanges();
            const element = fixture.debugElement.query(By.css('.igx-column-actions__columns'));
            expect(element.attributes.style).toBe('max-height: 10px;');

            expect(instance.pinningAction.columnsAreaMaxHeight).toEqual('10px');
        });

        it('should emit columnToggle event when a column is shown/hidden via the column hiding action', async () => {
            const spy = vi.spyOn(instance.hidingAction.columnToggle, 'emit');
            const hidingUI = $(TOOLBAR_HIDING_TAG);
            const grid = fixture.componentInstance.grid;
            fixture.detectChanges();
            const hidingActionButton = hidingUI.querySelector('button');
            const columnChooserElement = GridFunctions.getColumnHidingElement(fixture);

            hidingActionButton.click();
            await wait();
            fixture.detectChanges();

            GridFunctions.clickColumnChooserItem(columnChooserElement, 'ProductID');
            fixture.detectChanges();

            expect(instance.hidingAction.columnToggle.emit).toHaveBeenCalledTimes(1);
            expect(instance.hidingAction.columnToggle.emit).toHaveBeenCalledWith({ column: grid.getColumnByName('ProductID'), checked: false });

            // test after closing and reopening the hiding UI
            spy.mockClear();
            hidingActionButton.click();
            await wait();
            fixture.detectChanges();

            hidingActionButton.click();
            await wait();
            fixture.detectChanges();

            GridFunctions.clickColumnChooserItem(columnChooserElement, 'ProductID');
            fixture.detectChanges();

            expect(instance.hidingAction.columnToggle.emit).toHaveBeenCalledTimes(1);
            expect(instance.hidingAction.columnToggle.emit).toHaveBeenCalledWith({ column: grid.getColumnByName('ProductID'), checked: true });
        });
    });

    describe('Toolbar exporter in an OnPush host - ', () => {
        let fixture: ComponentFixture<OnPushToolbarExporterComponent>;

        const $ = (selector: string) => fixture.debugElement.nativeElement.querySelector(selector) as HTMLElement;

        beforeEach(async () => {
            fixture = TestBed.createComponent(OnPushToolbarExporterComponent);
            // Render only when Angular is notified, as in an app, so the test cannot force a refresh.
            fixture.autoDetectChanges();
            await fixture.whenStable();
        });

        it('should enable the export button and hide the progress bar when the export ends (#17853)', async () => {
            const excelExporter = TestBed.inject(IgxExcelExporterService);
            vi.spyOn(excelExporter, 'export').mockImplementation(() => {});

            const exporterButton = $(TOOLBAR_EXPORTER_TAG).querySelector('button');
            exporterButton.click();
            await fixture.whenStable();
            $('#btnExportExcel').click();
            await fixture.whenStable();

            expect(excelExporter.export).toHaveBeenCalledTimes(1);
            expect(exporterButton.disabled).toBe(true);
            expect($('igx-linear-bar')).toBeInstanceOf(HTMLElement);

            // The export ends outside of any template event handler.
            excelExporter.exportEnded.emit({ xlsx: null });
            await fixture.whenStable();

            expect(exporterButton.disabled).toBe(false);
            expect($('igx-linear-bar')).toBeNull();
        });
    });
});

@Component({
    template: `
    <igx-grid [data]="data" [autoGenerate]="true">
        @if (toolbarEnabled) {
            <igx-grid-toolbar [showProgress]="showProgress">
                @if (customContentEnabled) {
                    <p>{{ customContent }}</p>
                }
                @if (toolbarTitleEnabled) {
                    <igx-grid-toolbar-title>{{ toolbarTitle }}</igx-grid-toolbar-title>
                }
                @if (toolbarActionsEnabled) {
                    <igx-grid-toolbar-actions></igx-grid-toolbar-actions>
                }
            </igx-grid-toolbar>
        }
    </igx-grid>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [IgxGridComponent, IgxGridToolbarComponent, IgxGridToolbarActionsComponent, IgxGridToolbarTitleComponent]
})
export class DefaultToolbarComponent {
    public toolbarEnabled = true;
    public toolbarTitle = 'Custom title';
    public toolbarTitleEnabled = false;
    public customContentEnabled = false;
    public customContent = 'Custom Content';
    public toolbarActionsEnabled = false;
    public showProgress = false;
    public data = [];

    constructor() {
        this.data = [...DATA];
    }
}

@Component({
    template: `
    <igx-grid #grid [data]="data" [autoGenerate]="true">
        <igx-grid-toolbar>
            <igx-grid-toolbar-actions>
                <igx-grid-toolbar-pinning #pinningAction></igx-grid-toolbar-pinning>
                <igx-grid-toolbar-hiding #hidingAction ></igx-grid-toolbar-hiding>
                <igx-grid-toolbar-advanced-filtering #advancedFiltAction>
                    {{ advancedFilteringTitle }}
                </igx-grid-toolbar-advanced-filtering>
                <igx-grid-toolbar-exporter #exporterAction [exportCSV]="exportCSV" [exportExcel]="exportExcel" [exportPDF]="exportPDF" [filename]="exportFilename" (exportStarted)="exportStarted($event)">
                    {{ exporterText }}
                    <span id="excelEntry" excelText>{{ customExcelText }}</span>
                    <span id="csvEntry" csvText>{{ customCSVText }}</span>
                    <span id="pdfEntry" pdfText>{{ customPDFText }}</span>
                </igx-grid-toolbar-exporter>
            </igx-grid-toolbar-actions>
        </igx-grid-toolbar>
    </igx-grid>
    `,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [
        IgxGridComponent,
        IgxGridToolbarComponent,
        IgxGridToolbarActionsComponent,
        IgxGridToolbarPinningComponent,
        IgxGridToolbarHidingComponent,
        IgxGridToolbarAdvancedFilteringComponent,
        IgxGridToolbarExporterComponent
    ]
})
export class ToolbarActionsComponent {
    @ViewChild(IgxGridComponent, { static: true })
    public grid: IgxGridComponent;

    @ViewChild('pinningAction', { static: true })
    public pinningAction;

    @ViewChild('hidingAction', { static: true })
    public hidingAction;

    @ViewChild('advancedFiltAction', { static: true })
    public advancedFiltAction;

    @ViewChild('exporterAction', { static: true })
    public exporterAction;

    public data = [];
    public advancedFilteringTitle = 'Custom button text';
    public exportCSV = true;
    public exportExcel = true;
    public exportPDF = true;
    public exportFilename = '';
    public exporterText = 'Exporter Options';
    public customExcelText = '<< Excel export >>';
    public customCSVText = '<< CSV export >>';
    public customPDFText = '<< PDF export >>';
    public overlaySettings = {
        positionStrategy: new GlobalPositionStrategy(),
        scrollStrategy: new AbsoluteScrollStrategy(),
        modal: true,
        closeOnEscape: false
    };
    public exportStartCancelled = false;

    constructor() {
        this.data = [...DATA];
    }

    public exportStarted(args) {
        if (this.exportStartCancelled) {
            args.cancel = true;
        }
    }
}

@Component({
    template: `
    <igx-grid [data]="data" [autoGenerate]="true">
        <igx-grid-toolbar>
            <igx-grid-toolbar-actions>
                <igx-grid-toolbar-exporter></igx-grid-toolbar-exporter>
            </igx-grid-toolbar-actions>
        </igx-grid-toolbar>
    </igx-grid>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        IgxGridComponent,
        IgxGridToolbarComponent,
        IgxGridToolbarActionsComponent,
        IgxGridToolbarExporterComponent
    ]
})
export class OnPushToolbarExporterComponent {
    public data = [...DATA];
}
