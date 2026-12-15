import { ExportUtilities } from '../exporter-common/export-utilities';
import { IgxExcelExporterService } from './excel-exporter';
import { IgxExcelExporterOptions } from './excel-exporter-options';
import {
    DEFAULT_OWNER, ExportHeaderType, ExportRecordType, IColumnExportingEventArgs, IColumnList, IExportRecord
} from '../exporter-common/base-export-service';
import { WorksheetData } from './worksheet-data';
import { ZipWrapper } from './zip-verification-wrapper.spec';
import { FileContentData } from './test-data.service.spec';
import { SampleTestData } from '../../../../../test-utils/sample-test-data.spec';
import { first } from 'rxjs/operators';
import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('Excel Exporter #grid', () => {
    let exporter: IgxExcelExporterService;
    let options: IgxExcelExporterOptions;
    let actualData: FileContentData;

    beforeEach(() => {
        exporter = new IgxExcelExporterService();
        actualData = new FileContentData();
        options = new IgxExcelExporterOptions('ExcelExport');

        // Spy the saveBlobToFile method so the files are not really created
        vi.spyOn(ExportUtilities, 'saveBlobToFile').mockImplementation(() => {});
    });

    /* ExportData() tests */
    it('should not fail when data is empty.', async () => {
        options.alwaysExportHeaders = false;

        const wrapper = await getExportedData([], options);

        wrapper.verifyStructure();
        await wrapper.verifyTemplateFilesContent();
    });

    it('should export empty objects successfully.', async () => {
        options.alwaysExportHeaders = false;
        const wrapper = await getExportedData(SampleTestData.emptyObjectData(), options);

        wrapper.verifyStructure();
        await wrapper.verifyTemplateFilesContent();
    });

    it('should export string data without headers successfully.', async () => {
        options.columnWidth = 50;
        const wrapper = await getExportedData(SampleTestData.stringArray(), options);

        wrapper.verifyStructure();
        await wrapper.verifyTemplateFilesContent();
        await wrapper.verifyDataFilesContent(actualData.noHeadersStringDataContent);
    });

    it('should export date time data without headers successfully.', async () => {
        options.columnWidth = 50;
        const wrapper = await getExportedData(SampleTestData.excelDateArray(), options);

        wrapper.verifyStructure();
        await wrapper.verifyTemplateFilesContent('', true);
        await wrapper.verifyDataFilesContent(actualData.noHeadersDateTimeContent);
    });

    it('should export number data without headers successfully.', async () => {
        options.columnWidth = 50;
        const wrapper = await getExportedData(SampleTestData.numbersArray(), options);

        wrapper.verifyStructure();
        // await wrapper.verifyTemplateFilesContent();
        await wrapper.verifyDataFilesContent(actualData.noHeadersNumberDataContent);
    });

    it('should export object data without headers successfully.', async () => {
        const wrapper = await getExportedData(SampleTestData.noHeadersObjectArray(), options);

        wrapper.verifyStructure();
        await wrapper.verifyTemplateFilesContent();
        await wrapper.verifyDataFilesContent(actualData.noHeadersObjectDataContent);
    });

    it('should export regular data successfully.', async () => {
        options.columnWidth = 50;
        const wrapper = await getExportedData(SampleTestData.contactsData(), options);

        wrapper.verifyStructure();
        await wrapper.verifyTemplateFilesContent();
        await wrapper.verifyDataFilesContent(actualData.contactsDataContent);
    });

    it('should export data with missing values successfully.', async () => {
        options.columnWidth = 50;
        const wrapper = await getExportedData(SampleTestData.contactsDataPartial(), options);

        wrapper.verifyStructure();
        await wrapper.verifyTemplateFilesContent();
        await wrapper.verifyDataFilesContent(actualData.contactsPartialDataContent);
    });

    it('should export data with special characters successully.', async () => {
        options.columnWidth = 50;
        const wrapper = await getExportedData(SampleTestData.contactsFunkyData(), options);

        wrapper.verifyStructure();
        await wrapper.verifyTemplateFilesContent();
        await wrapper.verifyDataFilesContent(actualData.contactsFunkyDataContent);
    });

    it('should throw an exception when setting negative width and height.', () => {
        try {
            options.columnWidth = -1;
        } catch (ex) {
            expect((ex as Error).message).toBe('Invalid value for column width!');
        }

        try {
            options.rowHeight = -1;
        } catch (ex) {
            expect((ex as Error).message).toBe('Invalid value for row height!');
        }
    });

    it('should export data successfully when \'columnExporting\' is canceled.', async () => {
        options.columnWidth = 50;

        exporter.columnExporting.subscribe((args: IColumnExportingEventArgs) => {
            if (args.field === 'phone') {
                args.cancel = true;
            }
        });

        const wrapper = await getExportedData(SampleTestData.contactsData(), options);

        wrapper.verifyStructure();
        await wrapper.verifyTemplateFilesContent();
        await wrapper.verifyDataFilesContent(actualData.contactsDataSkippedColumnContent);
    });

    it('should not fail when data contains null characters (#14944).', async () => {
        options.columnWidth = 50;
        const wrapper = await getExportedData([
            'Terrance\u0000Orta',
            'Richard Mahoney\x00LongerName',
            'Donna\0Price',
            'Lisa Landers',
            'Dorothy H. Spencer'
        ], options);

        wrapper.verifyStructure();
        await wrapper.verifyTemplateFilesContent();
        await wrapper.verifyDataFilesContent(actualData.noHeadersStringDataWithNullChars);
    });

    const getExportedData = (data: any[], exportOptions: IgxExcelExporterOptions) => {
        const result = new Promise<ZipWrapper>((resolve) => {
            exporter.exportEnded.pipe(first()).subscribe((value) => {
                const wrapper = new ZipWrapper(value.xlsx);
                resolve(wrapper);
            });
            exporter.exportData(data, exportOptions);
        });
        return result;
    };

    describe('WorksheetData', () => {
        it('should not read the records on each isGroupedGrid and maxLevel access (#18114)', () => {
            const owner: IColumnList = {
                columns: [{ header: 'Name', field: 'Name', skip: false, headerType: ExportHeaderType.ColumnHeader, level: 0, columnSpan: 1 }],
                columnWidths: [100],
                indexOfLastPinnedColumn: -1,
                maxLevel: 0
            };
            const records: IExportRecord[] = Array.from({ length: 1000 }, (_, i) => ({
                data: { Name: `Name ${i}` },
                level: 0,
                type: ExportRecordType.DataRecord
            }));
            records.push({ data: { Name: { label: 'Count', value: 1000 } }, level: 0, type: ExportRecordType.SummaryRecord });

            // Count how many times a record is read by index.
            let reads = 0;
            const data = new Proxy(records, {
                get(target, property, receiver) {
                    if (typeof property === 'string' && /^\d+$/.test(property)) {
                        reads++;
                    }
                    return Reflect.get(target, property, receiver);
                }
            });

            const worksheetData = new WorksheetData(data, new IgxExcelExporterOptions('test'), null, 1, ['Name'], -1, [100],
                owner, new Map([[DEFAULT_OWNER, owner]]));
            const readsAfterInit = reads;

            // The worksheet writer reads these for every row and summary cell.
            for (let i = 0; i < records.length; i++) {
                expect(worksheetData.isGroupedGrid).toBe(false);
                expect(worksheetData.maxLevel).toBe(0);
            }

            expect(reads).toBe(readsAfterInit);
        });
    });
});
