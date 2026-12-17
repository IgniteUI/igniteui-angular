import { provideZonelessChangeDetection, QueryList } from '@angular/core';
import { TestBed, fakeAsync, tick, waitForAsync } from '@angular/core/testing';
import { IgxTabItemComponent } from './tab-item.component';
import { IgxTabsAlignment, IgxTabsComponent } from './tabs.component';
import { IgxTabHeaderComponent } from './tab-header.component';

import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { By } from '@angular/platform-browser';
import { RouterTestingModule } from '@angular/router/testing';
import { Router } from '@angular/router';
import { Location } from '@angular/common';
import {
    AddingSelectedTabComponent, BasicTabsComponent, TabsContactsComponent, TabsDisabledTestComponent, TabsRoutingDisabledTestComponent,
    TabsRoutingGuardTestComponent, TabsRoutingTestComponent, TabsRtlComponent, TabsTabsOnlyModeTest1Component,
    TabsTest2Component, TabsTestBug4420Component, TabsTestComponent, TabsTestCustomStylesComponent,
    TabsTestHtmlAttributesComponent, TabsTestSelectedTabComponent, TabsWithPrefixSuffixTestComponent,
    TemplatedTabsTestComponent, ZonelessTabsCollectionComponent
} from '../../../../test-utils/tabs-components.spec';
import { UIInteractions, wait } from '../../../../test-utils/ui-interactions.spec';
import { IgxTabContentComponent } from './tab-content.component';
import { RoutingTestGuard } from '../../../../test-utils/routing-test-guard.spec';
import { RoutingView1Component, RoutingView2Component, RoutingView3Component, RoutingView4Component, RoutingView5Component } from '../../../../test-utils/routing-view-components.spec';

/** Waits until `condition` holds, for up to `timeout` ms. */
const waitUntil = async (condition: () => boolean, timeout = 2000) => {
    const end = performance.now() + timeout;
    while (!condition() && performance.now() < end) {
        await wait(16);
    }
};

const KEY_RIGHT_EVENT = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true });
const KEY_LEFT_EVENT = new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true });
const KEY_HOME_EVENT = new KeyboardEvent('keydown', { key: 'Home', bubbles: true });
const KEY_END_EVENT = new KeyboardEvent('keydown', { key: 'End', bubbles: true });
const KEY_ENTER_EVENT = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true });
const KEY_SPACE_EVENT = new KeyboardEvent('keydown', { key: ' ', bubbles: true });

describe('IgxTabs', () => {

    const tabItemNormalCssClass = 'igx-tabs__header-item';
    const tabItemSelectedCssClass = 'igx-tabs__header-item--selected';
    const headerScrollCssClass = 'igx-tabs__header-scroll';
    const testRoutes = [
        { path: 'view1', component: RoutingView1Component, canActivate: [RoutingTestGuard] },
        { path: 'view2', component: RoutingView2Component, canActivate: [RoutingTestGuard] },
        { path: 'view3', component: RoutingView3Component, canActivate: [RoutingTestGuard] },
        { path: 'view4', component: RoutingView4Component, canActivate: [RoutingTestGuard] },
        { path: 'view5', component: RoutingView5Component, canActivate: [RoutingTestGuard] }
    ];

    beforeEach(waitForAsync(() => {

        TestBed.configureTestingModule({
            imports: [
                NoopAnimationsModule,
                RouterTestingModule.withRoutes(testRoutes),
                TabsTestHtmlAttributesComponent,
                TabsTestComponent,
                TabsTest2Component,
                TemplatedTabsTestComponent,
                TabsRoutingDisabledTestComponent,
                TabsTestSelectedTabComponent,
                TabsTestCustomStylesComponent,
                TabsTestBug4420Component,
                TabsRoutingTestComponent,
                TabsTabsOnlyModeTest1Component,
                TabsDisabledTestComponent,
                TabsRoutingGuardTestComponent,
                TabsWithPrefixSuffixTestComponent,
                TabsContactsComponent,
                AddingSelectedTabComponent,
                TabsRtlComponent
            ],
            providers: [RoutingTestGuard]
        }).compileComponents();
    }));

    describe('IgxTabs Html Attributes', () => {
        let fixture;

        beforeEach(waitForAsync(() => {
            fixture = TestBed.createComponent(TabsTestHtmlAttributesComponent);
            fixture.detectChanges();
        }));

        it('should set the correct attributes on the html elements', fakeAsync(() => {
            const igxTabs = document.querySelectorAll('igx-tabs');
            expect(igxTabs.length).toBe(2);
            const initialIndex = parseInt(document.querySelector('igx-tab-header').id.replace('igx-tabs-header-', ''), 10);

            igxTabs.forEach((tab, i) => {
                const tabHeaders = tab.querySelectorAll('igx-tab-header');
                const tabPanels = tab.querySelectorAll('igx-tab-content');
                expect(tabHeaders.length).toBe(3);
                expect(tabPanels.length).toBe(3);

                for (let itemIndex = 0; itemIndex < 3; itemIndex++) {
                    const headerId = `igx-tabs-header-${initialIndex + itemIndex + 3 * i}`;
                    const panelId = `igx-tabs-content-${initialIndex + itemIndex + 3 * i}`;

                    expect(tabHeaders[itemIndex].id).toEqual(headerId);
                    expect(tabPanels[itemIndex].id).toEqual(panelId);

                    expect(tabHeaders[itemIndex].getAttribute('aria-controls')).toEqual(panelId);
                    expect(tabPanels[itemIndex].getAttribute('aria-labelledby')).toEqual(headerId);
                }
            });
        }));
    });

    describe('IgxTabs Component with static Panels Definitions', () => {
        let fixture;
        let tabs;

        beforeEach(waitForAsync(() => {
            fixture = TestBed.createComponent(TabsTestComponent);
            fixture.detectChanges();
            tabs = fixture.componentInstance.tabs;
        }));

        it('should initialize igx-tabs, igx-tab-content and igx-tab-item', fakeAsync(() => {
            tick(100);
            fixture.detectChanges();

            const panels: IgxTabContentComponent[] = tabs.panels.toArray();
            const tabsItems: IgxTabItemComponent[] = tabs.items.toArray();

            expect(tabs).toBeDefined();
            expect(tabs instanceof IgxTabsComponent).toBeTruthy();
            expect(tabs.panels instanceof QueryList).toBeTruthy();
            expect(tabs.panels.length).toBe(3);

            for (let i = 0; i < tabs.panels.length; i++) {
                expect(panels[i] instanceof IgxTabContentComponent).toBeTruthy();
                expect(panels[i].tab).toBe(tabsItems[i]);
            }

            expect(tabs.items.length).toBe(3);

            for (let i = 0; i < tabs.items.length; i++) {
                expect(tabsItems[i] instanceof IgxTabItemComponent).toBeTruthy();
                expect(tabsItems[i].panelComponent).toBe(panels[i]);
            }
            tick();
        }));

        it('should initialize default values of properties', fakeAsync(() => {
            tick(100);
            fixture.detectChanges();

            expect(tabs.selectedIndex).toBe(0);

            tick(100);
            fixture.detectChanges();

            const tabItems = tabs.items.toArray();
            expect(tabItems[0].disabled).toBe(false);
            expect(tabItems[1].disabled).toBe(false);
        }));

        it('should initialize set/get properties', fakeAsync(() => {
            const icons = ['library_music', 'video_library', 'library_books'];

            tick(100);
            fixture.detectChanges();

            const tabItems = tabs.items.toArray();
            const tabHeaders = tabItems.map(item => item.headerComponent);
            const tabHeaderElements = tabHeaders.map(item => item.nativeElement);

            for (let i = 0; i < tabHeaderElements.length; i++) {
                const headerDiv = tabHeaderElements[i].firstChild;
                expect(headerDiv.firstChild.localName).toBe('igx-icon');
                expect(headerDiv.firstChild.innerText).toBe(icons[i]);
                expect(headerDiv.lastChild.localName).toBe('span');
                expect(headerDiv.lastChild.innerText).toBe('Tab ' + (i + 1));
            }
            tick();
        }));

        it('should select/deselect tabs', fakeAsync(() => {
            fixture.detectChanges();

            expect(tabs.selectedIndex).toBe(0);

            tick(100);
            fixture.detectChanges();
            const tabItems = tabs.items.toArray();
            const tab1: IgxTabItemComponent = tabItems[0];
            const tab2: IgxTabItemComponent = tabItems[1];

            tab2.selected = true;

            tick(100);
            fixture.detectChanges();

            expect(tabs.selectedIndex).toBe(1);
            expect(tabs.selectedItem).toBe(tab2);
            expect(tab2.selected).toBeTruthy();
            expect(tab1.selected).toBeFalsy();

            tab1.selected = true;

            tick(100);
            fixture.detectChanges();

            expect(tabs.selectedIndex).toBe(0);
            expect(tabs.selectedItem).toBe(tab1);
            expect(tab1.selected).toBeTruthy();
            expect(tab2.selected).toBeFalsy();

            // Disabled tab is selectable programmatically
            tab2.disabled = true;
            tick(100);
            fixture.detectChanges();

            tab2.selected = true;

            tick(100);
            fixture.detectChanges();

            expect(tabs.selectedIndex).toBe(1);
            expect(tabs.selectedItem).toBe(tab2);
            expect(tab2.selected).toBeTruthy();
            expect(tab1.selected).toBeFalsy();
        }));

        it('should select next/previous tab when pressing right/left arrow', fakeAsync(() => {
            tick(100);
            fixture.detectChanges();
            const headers = tabs.items.map(item => item.headerComponent.nativeElement);

            headers[0].focus();
            headers[0].dispatchEvent(KEY_RIGHT_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabs.selectedIndex).toBe(1);

            headers[1].dispatchEvent(KEY_RIGHT_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabs.selectedIndex).toBe(2);

            headers[2].dispatchEvent(KEY_RIGHT_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabs.selectedIndex).toBe(0);

            headers[0].dispatchEvent(KEY_LEFT_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabs.selectedIndex).toBe(2);

            headers[2].dispatchEvent(KEY_LEFT_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabs.selectedIndex).toBe(1);
        }));

        it('should select first/last tab when pressing home/end button', fakeAsync(() => {
            tick(100);
            fixture.detectChanges();
            const headers = tabs.items.map(item => item.headerComponent.nativeElement);

            headers[0].focus();
            headers[0].dispatchEvent(KEY_END_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabs.selectedIndex).toBe(2);

            headers[2].dispatchEvent(KEY_HOME_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabs.selectedIndex).toBe(0);
        }));

        it('should scroll tab area when clicking left/right scroll buttons', fakeAsync(() => {
            tick(100);
            fixture.detectChanges();

            fixture.componentInstance.wrapperDiv.nativeElement.style.width = '200px';
            tick(100);
            fixture.detectChanges();

            const rightScrollButton = tabs.headerContainer.nativeElement.children[2];
            window.dispatchEvent(new Event('resize'));
            rightScrollButton.dispatchEvent(new Event('click', { bubbles: true }));

            tick(100);
            fixture.detectChanges();
            expect(tabs.offset).toBeGreaterThan(0);

            tabs.scrollPrev(null);

            tick(100);
            fixture.detectChanges();
            expect(tabs.offset).toBe(0);
        }));

        it('should select tab on click', fakeAsync(() => {
            tick(100);
            fixture.detectChanges();
            const headers = tabs.items.map(item => item.headerComponent.nativeElement);

            fixture.componentInstance.wrapperDiv.nativeElement.style.width = '400px';
            tick(100);
            fixture.detectChanges();

            headers[2].dispatchEvent(new Event('click', { bubbles: true }));
            tick(200);
            fixture.detectChanges();
            expect(tabs.selectedIndex).toBe(2);

            headers[0].dispatchEvent(new Event('click', { bubbles: true }));
            tick(200);
            fixture.detectChanges();
            expect(tabs.selectedIndex).toBe(0);
        }));

        it('should not select disabled tabs when navigating with left/right/home/end', fakeAsync(() => {
            fixture = TestBed.createComponent(TabsDisabledTestComponent);
            tabs = fixture.componentInstance.tabs;
            tick(100);
            fixture.detectChanges();
            const headerElements = tabs.items.map(item => item.headerComponent.nativeElement);

            headerElements[1].click();
            headerElements[1].dispatchEvent(KEY_RIGHT_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabs.selectedIndex).toBe(3);

            headerElements[3].dispatchEvent(KEY_RIGHT_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabs.selectedIndex).toBe(1);

            headerElements[1].dispatchEvent(KEY_LEFT_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabs.selectedIndex).toBe(3);

            headerElements[3].dispatchEvent(KEY_LEFT_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabs.selectedIndex).toBe(1);

            headerElements[1].dispatchEvent(KEY_END_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabs.selectedIndex).toBe(3);

            headerElements[3].dispatchEvent(KEY_HOME_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabs.selectedIndex).toBe(1);
        }));

        it('should keep the selection and the focus when navigating with left/right/home/end and all tabs are disabled', fakeAsync(() => {
            fixture = TestBed.createComponent(TabsDisabledTestComponent);
            tabs = fixture.componentInstance.tabs;
            tick(100);
            fixture.detectChanges();
            tabs.items.forEach(item => item.disabled = true);
            fixture.detectChanges();
            const header = tabs.items.get(1).headerComponent.nativeElement;
            header.focus();

            for (const event of [KEY_END_EVENT, KEY_HOME_EVENT, KEY_RIGHT_EVENT, KEY_LEFT_EVENT]) {
                header.dispatchEvent(event);
                tick(200);
                fixture.detectChanges();
                expect(tabs.selectedIndex).withContext(event.key).toBe(1);
                expect(document.activeElement).withContext(event.key).toBe(header);
            }
        }));
    });

    describe('IgxTabs Component with custom content in headers', () => {
        let fixture;
        let tabs;

        beforeEach(waitForAsync(() => {
            fixture = TestBed.createComponent(TemplatedTabsTestComponent);
            tabs = fixture.componentInstance.tabs;
        }));

        it('should initialize igx-tab-header with custom content', fakeAsync(() => {
            tick(100);
            fixture.detectChanges();
            expect(tabs.items.length).toBe(3);
            const headerDivs = tabs.items.map(item => item.headerComponent.nativeElement.firstChild); //Get header's div containers

            headerDivs.forEach((header, i) => {
                expect(header.firstChild.innerText).toBe(`T${i + 1}`);
                expect(header.lastChild.innerText).toBe(`Tab ${i + 1}`);
            });
            tick();
        }));

        it('should change selection in runtime using selectedIndex', fakeAsync(() => {
            tick(100);
            fixture.detectChanges();

            const tabsItems = tabs.items.toArray();
            expect(tabs.selectedIndex).toBe(0);
            expect(tabs.selectedItem).toBe(tabsItems[0]);

            tabs.selectedIndex = 2;
            tick(100);
            fixture.detectChanges();

            expect(tabs.selectedItem).toBe(tabsItems[2]);
            expect(tabs.selectedItem.headerComponent.nativeElement.firstChild.lastChild.innerText).toBe('Tab 3');
        }));

    });

    describe('IgxTabs Miscellaneous Tests', () => {

        it('check selection when tabs collection is modified', fakeAsync(() => {
            const fixture = TestBed.createComponent(TabsTest2Component);
            const tabs = fixture.componentInstance.tabs;
            fixture.detectChanges();

            tick(100);
            fixture.detectChanges();

            const tabItems = tabs.items.toArray();
            const tab3: IgxTabItemComponent = tabItems[2];

            tick(100);
            fixture.detectChanges();
            expect(tabs.selectedIndex).toBe(0);

            tab3.selected = true;
            tick(200);
            fixture.detectChanges();

            expect(tabs.selectedIndex).toBe(2);

            fixture.componentInstance.resetCollectionFourTabs();
            fixture.detectChanges();
            tick(200);
            expect(tabs.selectedIndex).toBe(2);

            fixture.componentInstance.resetCollectionOneTab();
            tick(100);
            fixture.detectChanges();

            tick(100);
            fixture.detectChanges();
            expect(tabs.selectedIndex).toBe(0);

            fixture.componentInstance.resetCollectionTwoTabs();
            tick(100);
            fixture.detectChanges();

            tick(100);
            fixture.detectChanges();
            expect(tabs.selectedIndex).toBe(0);

            fixture.componentInstance.resetToEmptyCollection();
            tick(100);
            fixture.detectChanges();

            tick(100);
            fixture.detectChanges();
            expect(tabs.panels.length).toBe(0);
            expect(tabs.selectedItem).toBe(null);
        }));

        it('should select third tab by default', fakeAsync(() => {
            const fixture = TestBed.createComponent(TabsTestSelectedTabComponent);
            const tabs = fixture.componentInstance.tabs;

            tick(100);
            fixture.detectChanges();
            expect(tabs.selectedIndex).toBe(2);

            tick(100);
            fixture.detectChanges();
            expect(tabs.items.toArray()[2].selected).toBeTruthy();

            tick(100);
            fixture.detectChanges();
            expect(tabs.selectedIndicator.nativeElement.style.transform).toBe('translate(180px)');
        }));

        it('tabs in drop down, bug #4420 - check selection indicator width', fakeAsync(() => {
            const fixture = TestBed.createComponent(TabsTestBug4420Component);
            const dom = fixture.debugElement;
            const tabs = fixture.componentInstance.tabs;
            tick(50);
            fixture.detectChanges();

            const button = dom.query(By.css('.igx-button--flat'));
            UIInteractions.simulateClickAndSelectEvent(button);
            tick(50);
            fixture.detectChanges();

            expect(tabs.selectedIndex).toBe(1);
            const selectedPanel = document.getElementsByTagName('igx-tab-content')[1] as HTMLElement;
            expect(selectedPanel.innerText.trim()).toEqual('Tab content 2');
            const indicator = dom.query(By.css('.igx-tabs__header-active-indicator'));
            expect(indicator.nativeElement.style.width).toBe('90px');
        }));

        it('add a tab with selected set to true', fakeAsync(() => {
            const fixture = TestBed.createComponent(AddingSelectedTabComponent);
            const tabs = fixture.componentInstance.tabs;
            fixture.detectChanges();

            tick(100);
            fixture.detectChanges();

            expect(tabs.items.length).toBe(2);
            expect(tabs.selectedIndex).toBe(0);

            fixture.componentInstance.addTab();
            fixture.detectChanges();
            tick(100);

            expect(tabs.items.length).toBe(3);
            expect(tabs.selectedIndex).toBe(2);
        }));
    });

    describe('Routing Navigation Tests', () => {
        let router;
        let location;
        let fixture;
        let tabsComp;
        let headerElements;
        let tabItems;

        beforeEach(waitForAsync(() => {
            router = TestBed.inject(Router);
            location = TestBed.inject(Location);
            fixture = TestBed.createComponent(TabsRoutingTestComponent);
            tabsComp = fixture.componentInstance.tabs;
            fixture.detectChanges();
            tabItems = tabsComp.items.toArray();
            headerElements = tabItems.map(item => item.headerComponent.nativeElement);
        }));

        it('should navigate to the correct URL when clicking on tab buttons', fakeAsync(() => {
            fixture.ngZone.run(() => router.initialNavigation());
            tick();
            expect(location.path()).toBe('/');

            fixture.ngZone.run(() => {
                UIInteractions.simulateClickAndSelectEvent(headerElements[2]);
            });
            tick();
            expect(location.path()).toBe('/view3');

            fixture.ngZone.run(() => {
                UIInteractions.simulateClickAndSelectEvent(headerElements[1]);
            });
            tick();
            expect(location.path()).toBe('/view2');

            fixture.ngZone.run(() => {
                UIInteractions.simulateClickAndSelectEvent(headerElements[0]);
            });
            tick();
            expect(location.path()).toBe('/view1');
        }));

        it('should select the correct tab button/panel when navigating an URL', fakeAsync(() => {
            fixture.ngZone.run(() => router.initialNavigation());
            tick();
            expect(location.path()).toBe('/');

            fixture.ngZone.run(() => {
                router.navigate(['/view3']);
            });
            tick();
            expect(location.path()).toBe('/view3');
            fixture.detectChanges();
            expect(tabsComp.selectedIndex).toBe(2);
            expect(tabItems[2].selected).toBe(true);
            expect(tabItems[0].selected).toBe(false);
            expect(tabItems[1].selected).toBe(false);

            fixture.ngZone.run(() => {
                router.navigate(['/view2']);
            });
            tick();
            expect(location.path()).toBe('/view2');
            fixture.detectChanges();
            expect(tabsComp.selectedIndex).toBe(1);
            expect(tabItems[1].selected).toBe(true);
            expect(tabItems[0].selected).toBe(false);
            expect(tabItems[2].selected).toBe(false);

            fixture.ngZone.run(() => {
                router.navigate(['/view1']);
            });
            tick();
            expect(location.path()).toBe('/view1');
            fixture.detectChanges();
            expect(tabsComp.selectedIndex).toBe(0);
            expect(tabItems[0].selected).toBe(true);
            expect(tabItems[1].selected).toBe(false);
            expect(tabItems[2].selected).toBe(false);
        }));

        it('should focus next/previous tab when pressing right/left arrow', fakeAsync(() => {
            tabsComp.activation = 'manual';
            tick();
            fixture.detectChanges();

            headerElements[0].click();
            tick(200);
            fixture.detectChanges();
            expect(tabsComp.selectedIndex).toBe(0);

            headerElements[0].dispatchEvent(KEY_RIGHT_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabsComp.selectedIndex).toBe(0);
            expect(document.activeElement).toBe(headerElements[1]);

            headerElements[1].dispatchEvent(KEY_RIGHT_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabsComp.selectedIndex).toBe(0);
            expect(document.activeElement).toBe(headerElements[2]);

            headerElements[2].dispatchEvent(KEY_RIGHT_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabsComp.selectedIndex).toBe(0);
            expect(document.activeElement).toBe(headerElements[0]);

            headerElements[0].dispatchEvent(KEY_LEFT_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabsComp.selectedIndex).toBe(0);
            expect(document.activeElement).toBe(headerElements[2]);

            headerElements[2].dispatchEvent(KEY_LEFT_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabsComp.selectedIndex).toBe(0);
            expect(document.activeElement).toBe(headerElements[1]);
        }));

        it('should focus first/last tab when pressing home/end button', fakeAsync(() => {
            tabsComp.activation = 'manual';
            tick();
            fixture.detectChanges();

            headerElements[0].click();
            tick(200);
            fixture.detectChanges();
            expect(tabsComp.selectedIndex).toBe(0);

            headerElements[0].dispatchEvent(KEY_END_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabsComp.selectedIndex).toBe(0);
            expect(document.activeElement).toBe(headerElements[2]);

            headerElements[2].dispatchEvent(KEY_HOME_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabsComp.selectedIndex).toBe(0);
            expect(document.activeElement).toBe(headerElements[0]);
        }));

        it('should select focused tabs on enter/space', fakeAsync(() => {
            tabsComp.activation = 'manual';
            tick();
            fixture.detectChanges();

            headerElements[0].click();
            tick(200);
            fixture.detectChanges();
            expect(tabsComp.selectedIndex).toBe(0);

            headerElements[0].dispatchEvent(KEY_LEFT_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabsComp.selectedIndex).toBe(0);
            expect(document.activeElement).toBe(headerElements[2]);

            headerElements[2].dispatchEvent(KEY_ENTER_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabsComp.selectedIndex).toBe(2);
            expect(document.activeElement).toBe(headerElements[2]);

            headerElements[2].dispatchEvent(KEY_HOME_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabsComp.selectedIndex).toBe(2);
            expect(document.activeElement).toBe(headerElements[0]);

            headerElements[0].dispatchEvent(KEY_SPACE_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabsComp.selectedIndex).toBe(0);
            expect(document.activeElement).toBe(headerElements[0]);
        }));

        it('should not focus disabled tabs when navigating with keyboard', fakeAsync(() => {
            fixture = TestBed.createComponent(TabsRoutingDisabledTestComponent);
            tabsComp = fixture.componentInstance.tabs;
            fixture.detectChanges();
            tabItems = tabsComp.items.toArray();
            headerElements = tabItems.map(item => item.headerComponent.nativeElement);

            headerElements[1].click();
            tick(200);
            fixture.detectChanges();

            headerElements[1].dispatchEvent(KEY_RIGHT_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(document.activeElement).toBe(headerElements[3]);

            headerElements[3].dispatchEvent(KEY_HOME_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(document.activeElement).toBe(headerElements[1]);

            headerElements[1].dispatchEvent(KEY_LEFT_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(document.activeElement).toBe(headerElements[3]);
        }));

        it('should not navigate to an URL blocked by activate guard', fakeAsync(() => {
            fixture = TestBed.createComponent(TabsRoutingGuardTestComponent);
            tabsComp = fixture.componentInstance.tabs;
            fixture.detectChanges();
            tabItems = tabsComp.items.toArray();
            headerElements = tabItems.map(item => item.headerComponent.nativeElement);

            fixture.ngZone.run(() => {
                router.initialNavigation();
            });
            tick();
            expect(location.path()).toBe('/');

            fixture.ngZone.run(() => {
                UIInteractions.simulateClickAndSelectEvent(headerElements[0]);
            });
            tick();
            expect(location.path()).toBe('/view1');
            fixture.detectChanges();
            expect(tabsComp.selectedIndex).toBe(0);
            expect(tabItems[0].selected).toBe(true);
            expect(tabItems[1].selected).toBe(false);

            fixture.ngZone.run(() => {
                UIInteractions.simulateClickAndSelectEvent(headerElements[1]);
            });
            tick();
            expect(location.path()).toBe('/view1');
            fixture.detectChanges();
            expect(tabsComp.selectedIndex).toBe(0);
            expect(tabItems[0].selected).toBe(true);
            expect(tabItems[1].selected).toBe(false);
        }));

        it('should set auto activation mode by default and change selectedIndex on arrow keys', fakeAsync(() => {
            expect(tabsComp.activation).toBe('auto');

            headerElements[0].dispatchEvent(KEY_RIGHT_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabsComp.selectedIndex).toBe(1);

            headerElements[1].dispatchEvent(KEY_RIGHT_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabsComp.selectedIndex).toBe(2);
        }));

        it('should update focus and selectedIndex correctly in auto mode when navigating with arrow keys', fakeAsync(() => {
            expect(tabsComp.selectedIndex).toBe(-1);

            headerElements[0].dispatchEvent(KEY_RIGHT_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabsComp.selectedIndex).toBe(1);
            expect(document.activeElement).toBe(headerElements[1]);

            headerElements[1].dispatchEvent(KEY_RIGHT_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabsComp.selectedIndex).toBe(2);
            expect(document.activeElement).toBe(headerElements[2]);

            headerElements[2].dispatchEvent(KEY_LEFT_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabsComp.selectedIndex).toBe(1);
            expect(document.activeElement).toBe(headerElements[1]);

            headerElements[1].dispatchEvent(KEY_LEFT_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabsComp.selectedIndex).toBe(0);
            expect(document.activeElement).toBe(headerElements[0]);
        }));

        it('should not change selectedIndex when using arrow keys in manual mode', fakeAsync(() => {
            tabsComp.activation = 'manual';
            fixture.detectChanges();

            headerElements[0].click();
            tick(200);
            fixture.detectChanges();
            expect(tabsComp.selectedIndex).toBe(0);

            headerElements[0].dispatchEvent(KEY_RIGHT_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabsComp.selectedIndex).toBe(0);
            expect(document.activeElement).toBe(headerElements[1]);

            headerElements[1].dispatchEvent(KEY_RIGHT_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabsComp.selectedIndex).toBe(0);
            expect(document.activeElement).toBe(headerElements[2]);
        }));

        it('should select focused tab on Enter or Space in manual mode', fakeAsync(() => {
            tabsComp.activation = 'manual';
            fixture.detectChanges();

            headerElements[0].click();
            tick(200);
            fixture.detectChanges();
            expect(tabsComp.selectedIndex).toBe(0);

            headerElements[0].dispatchEvent(KEY_RIGHT_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabsComp.selectedIndex).toBe(0);
            expect(document.activeElement).toBe(headerElements[1]);

            headerElements[1].dispatchEvent(KEY_ENTER_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabsComp.selectedIndex).toBe(1);

            headerElements[1].dispatchEvent(KEY_RIGHT_EVENT);
            tick(200);
            fixture.detectChanges();
            headerElements[2].dispatchEvent(KEY_SPACE_EVENT);
            tick(200);
            fixture.detectChanges();
            expect(tabsComp.selectedIndex).toBe(2);
        }));
    });

    describe('Tabs-only Mode With Initial Selection Set on TabItems Tests', () => {
        let fixture;
        let tabsComp;
        let tabItems;
        let headerElements;

        beforeEach(waitForAsync(() => {
            fixture = TestBed.createComponent(TabsTabsOnlyModeTest1Component);
            tabsComp = fixture.componentInstance.tabs;
            fixture.detectChanges();
            tabItems = tabsComp.items.toArray();
            headerElements = tabItems.map(item => item.headerComponent.nativeElement);
        }));

        it('should retain the correct initial selection set by the isSelected property', () => {
            expect(tabItems[0].selected).toBe(false);
            expect(headerElements[0].classList.contains(tabItemNormalCssClass)).toBe(true);

            expect(tabItems[1].selected).toBe(true);
            expect(headerElements[1].classList.contains(tabItemSelectedCssClass)).toBe(true);

            expect(tabItems[2].selected).toBe(false);
            expect(headerElements[2].classList.contains(tabItemNormalCssClass)).toBe(true);
        });

        it('should hide the selection indicator when no tab item is selected', () => {
            expect(tabsComp.selectedIndicator.nativeElement.style.visibility).toBe('visible');
            tabItems[1].selected = false;
            fixture.detectChanges();
            expect(tabsComp.selectedIndicator.nativeElement.style.visibility).toBe('hidden');
        });
    });

    describe('Tabs-only Mode With Initial Selection Set on Tabs Component Tests', () => {
        let fixture;
        let tabsComp;
        let tabItems;
        let headerElements;

        beforeEach(waitForAsync(() => {
            fixture = TestBed.createComponent(TabsTabsOnlyModeTest1Component);
            tabsComp = fixture.componentInstance.tabs;
            tabsComp.selectedIndex = 2;
            fixture.detectChanges();
            tabItems = tabsComp.items.toArray();
            headerElements = tabItems.map(item => item.headerComponent.nativeElement);
        }));

        it('should retain the correct initial selection set by the selectedIndex property', () => {
            fixture.detectChanges();

            expect(tabItems[0].selected).toBe(false);
            expect(headerElements[0].classList.contains(tabItemNormalCssClass)).toBe(true);

            expect(tabItems[1].selected).toBe(false);
            expect(headerElements[1].classList.contains(tabItemNormalCssClass)).toBe(true);

            expect(tabItems[2].selected).toBe(true);
            expect(headerElements[2].classList.contains(tabItemSelectedCssClass)).toBe(true);
        });

    });

    describe('Events', () => {
        let fixture;
        let tabs;
        let tabItems;
        let headers;
        let itemChangeSpy;
        let indexChangeSpy;
        let indexChangingSpy;

        describe('', () => {
            beforeEach(waitForAsync(() => {
                fixture = TestBed.createComponent(TabsTestComponent);
                fixture.detectChanges();
                tabs = fixture.componentInstance.tabs;
                tabItems = tabs.items.toArray();
                headers = tabItems.map(item => item.headerComponent.nativeElement);
                itemChangeSpy = spyOn(tabs.selectedItemChange, 'emit').and.callThrough();
                indexChangeSpy = spyOn(tabs.selectedIndexChange, 'emit').and.callThrough();
                indexChangingSpy = spyOn(tabs.selectedIndexChanging, 'emit').and.callThrough();
            }));

            it('Validate the fired events on clicking tab headers.', fakeAsync(() => {
                tick(100);

                headers[1].dispatchEvent(new Event('click', { bubbles: true }));
                tick(200);
                fixture.detectChanges();
                expect(tabs.selectedIndex).toBe(1);

                expect(indexChangingSpy).toHaveBeenCalledWith({
                    owner: tabs,
                    cancel: false,
                    oldIndex: 0,
                    newIndex: 1
                });
                expect(indexChangeSpy).toHaveBeenCalledWith(1);
                expect(itemChangeSpy).toHaveBeenCalledWith({
                    owner: tabs,
                    oldItem: tabItems[0],
                    newItem: tabItems[1]
                });
            }));

            it('Cancel selectedIndexChanging event.', fakeAsync(() => {
                tick(100);
                tabs.selectedIndexChanging.pipe().subscribe((e) => e.cancel = true);
                fixture.detectChanges();

                headers[1].dispatchEvent(new Event('click', { bubbles: true }));
                tick(200);
                fixture.detectChanges();
                expect(tabs.selectedIndex).toBe(0);

                expect(indexChangingSpy).toHaveBeenCalledWith({
                    owner: tabs,
                    cancel: true,
                    oldIndex: 0,
                    newIndex: 1
                });
                expect(indexChangeSpy).not.toHaveBeenCalled();
                expect(itemChangeSpy).not.toHaveBeenCalled();
            }));

            it('Validate the fired events when navigating between tabs with left and right arrows.', fakeAsync(() => {
                tick(100);

                headers[0].focus();
                headers[0].dispatchEvent(KEY_RIGHT_EVENT);
                tick(200);
                fixture.detectChanges();
                expect(tabs.selectedIndex).toBe(1);

                expect(indexChangingSpy).toHaveBeenCalledWith({
                    owner: tabs,
                    cancel: false,
                    oldIndex: 0,
                    newIndex: 1
                });
                expect(indexChangeSpy).toHaveBeenCalledWith(1);
                expect(itemChangeSpy).toHaveBeenCalledWith({
                    owner: tabs,
                    oldItem: tabItems[0],
                    newItem: tabItems[1]
                });

                headers[1].dispatchEvent(KEY_LEFT_EVENT);
                tick(200);
                fixture.detectChanges();
                expect(tabs.selectedIndex).toBe(0);

                expect(indexChangingSpy).toHaveBeenCalledWith({
                    owner: tabs,
                    cancel: false,
                    oldIndex: 1,
                    newIndex: 0
                });
                expect(indexChangeSpy).toHaveBeenCalledWith(0);
                expect(itemChangeSpy).toHaveBeenCalledWith({
                    owner: tabs,
                    oldItem: tabItems[1],
                    newItem: tabItems[0]
                });
            }));

            it('Validate the fired events when navigating between tabs with home and end keys.', fakeAsync(() => {
                tick(100);

                headers[0].focus();
                headers[0].dispatchEvent(KEY_END_EVENT);
                tick(200);
                fixture.detectChanges();
                expect(tabs.selectedIndex).toBe(2);

                expect(itemChangeSpy).toHaveBeenCalledWith({
                    owner: tabs,
                    oldItem: tabItems[0],
                    newItem: tabItems[2]
                });
                expect(indexChangingSpy).toHaveBeenCalledWith({
                    owner: tabs,
                    cancel: false,
                    oldIndex: 0,
                    newIndex: 2
                });
                expect(indexChangeSpy).toHaveBeenCalledWith(2);

                headers[2].dispatchEvent(KEY_HOME_EVENT);
                tick(200);
                fixture.detectChanges();
                expect(tabs.selectedIndex).toBe(0);

                expect(itemChangeSpy).toHaveBeenCalledWith({
                    owner: tabs,
                    oldItem: tabItems[2],
                    newItem: tabItems[0]
                });
                expect(indexChangingSpy).toHaveBeenCalledWith({
                    owner: tabs,
                    cancel: false,
                    oldIndex: 2,
                    newIndex: 0
                });
                expect(indexChangeSpy).toHaveBeenCalledWith(0);
            }));
        });

        describe('& Routing', () => {
            let router;
            let location;
            beforeEach(waitForAsync(() => {
                router = TestBed.inject(Router);
                location = TestBed.inject(Location);
                fixture = TestBed.createComponent(TabsRoutingTestComponent);
                tabs = fixture.componentInstance.tabs;
                fixture.detectChanges();
                tabItems = tabs.items.toArray();
                headers = tabItems.map(item => item.headerComponent.nativeElement);
                itemChangeSpy = spyOn(tabs.selectedItemChange, 'emit');
                indexChangeSpy = spyOn(tabs.selectedIndexChange, 'emit');
                indexChangingSpy = spyOn(tabs.selectedIndexChanging, 'emit');
            }));

            it('Validate the events are not fired on clicking tab headers before pressing enter/space key.', fakeAsync(() => {
                fixture.ngZone.run(() => router.initialNavigation());
                tick();
                expect(location.path()).toBe('/');

                fixture.ngZone.run(() => {
                    UIInteractions.simulateClickAndSelectEvent(headers[1]);
                });
                tick();
                expect(location.path()).toBe('/view2');
                expect(tabs.selectedIndex).toBe(-1);

                expect(indexChangingSpy).not.toHaveBeenCalled();
                expect(indexChangeSpy).not.toHaveBeenCalled();
                expect(itemChangeSpy).not.toHaveBeenCalled();

                headers[1].dispatchEvent(KEY_ENTER_EVENT);
                tick(200);
                fixture.detectChanges();

                expect(indexChangingSpy).toHaveBeenCalledWith({
                    owner: tabs,
                    cancel: false,
                    oldIndex: -1,
                    newIndex: 1
                });
                expect(indexChangeSpy).toHaveBeenCalledWith(1);
                expect(itemChangeSpy).toHaveBeenCalledWith({
                    owner: tabs,
                    oldItem: undefined,
                    newItem: tabItems[1]
                });
            }));

            it('Validate the events are not fired when navigating between tabs with arrow keys before pressing enter/space key.',
                fakeAsync(() => {
                    tabs.activation = 'manual';
                    tick();
                    fixture.detectChanges();

                    tick(100);
                    headers[0].focus();

                    headers[0].dispatchEvent(KEY_LEFT_EVENT);
                    tick(200);
                    fixture.detectChanges();

                    expect(indexChangingSpy).not.toHaveBeenCalled();
                    expect(indexChangeSpy).not.toHaveBeenCalled();
                    expect(itemChangeSpy).not.toHaveBeenCalled();

                    headers[2].dispatchEvent(KEY_ENTER_EVENT);
                    tick(200);
                    fixture.detectChanges();

                    expect(indexChangingSpy).toHaveBeenCalledWith({
                        owner: tabs,
                        cancel: false,
                        oldIndex: -1,
                        newIndex: 2
                    });
                    expect(indexChangeSpy).toHaveBeenCalledWith(2);
                    expect(itemChangeSpy).toHaveBeenCalledWith({
                        owner: tabs,
                        oldItem: undefined,
                        newItem: tabItems[2]
                    });

                    expect(indexChangingSpy).toHaveBeenCalledTimes(1);
                    expect(indexChangeSpy).toHaveBeenCalledTimes(1);
                    expect(itemChangeSpy).toHaveBeenCalledTimes(1);

                    headers[2].dispatchEvent(KEY_RIGHT_EVENT);
                    tick(200);
                    fixture.detectChanges();

                    expect(indexChangingSpy).toHaveBeenCalledTimes(1);
                    expect(indexChangeSpy).toHaveBeenCalledTimes(1);
                    expect(itemChangeSpy).toHaveBeenCalledTimes(1);

                    headers[0].dispatchEvent(KEY_SPACE_EVENT);
                    tick(200);
                    fixture.detectChanges();

                    expect(indexChangingSpy).toHaveBeenCalledWith({
                        owner: tabs,
                        cancel: false,
                        oldIndex: 2,
                        newIndex: 0
                    });
                    expect(indexChangeSpy).toHaveBeenCalledWith(0);
                    expect(itemChangeSpy).toHaveBeenCalledWith({
                        owner: tabs,
                        oldItem: tabItems[2],
                        newItem: tabItems[0]
                    });

                    expect(indexChangingSpy).toHaveBeenCalledTimes(2);
                    expect(indexChangeSpy).toHaveBeenCalledTimes(2);
                    expect(itemChangeSpy).toHaveBeenCalledTimes(2);
                }));

            it('Validate the events are not fired when navigating between tabs with home/end before pressing enter/space key.',
                fakeAsync(() => {
                    tabs.activation = 'manual';
                    tick();
                    fixture.detectChanges();

                    tick(100);
                    headers[0].focus();

                    headers[0].dispatchEvent(KEY_END_EVENT);
                    tick(200);
                    fixture.detectChanges();

                    expect(indexChangingSpy).not.toHaveBeenCalled();
                    expect(indexChangeSpy).not.toHaveBeenCalled();
                    expect(itemChangeSpy).not.toHaveBeenCalled();

                    headers[2].dispatchEvent(KEY_ENTER_EVENT);
                    tick(200);
                    fixture.detectChanges();

                    expect(indexChangingSpy).toHaveBeenCalledWith({
                        owner: tabs,
                        cancel: false,
                        oldIndex: -1,
                        newIndex: 2
                    });
                    expect(indexChangeSpy).toHaveBeenCalledWith(2);
                    expect(itemChangeSpy).toHaveBeenCalledWith({
                        owner: tabs,
                        oldItem: undefined,
                        newItem: tabItems[2]
                    });

                    expect(indexChangingSpy).toHaveBeenCalledTimes(1);
                    expect(indexChangeSpy).toHaveBeenCalledTimes(1);
                    expect(itemChangeSpy).toHaveBeenCalledTimes(1);

                    headers[2].dispatchEvent(KEY_HOME_EVENT);
                    tick(200);
                    fixture.detectChanges();

                    expect(indexChangingSpy).toHaveBeenCalledTimes(1);
                    expect(indexChangeSpy).toHaveBeenCalledTimes(1);
                    expect(itemChangeSpy).toHaveBeenCalledTimes(1);

                    headers[0].dispatchEvent(KEY_SPACE_EVENT);
                    tick(200);
                    fixture.detectChanges();

                    expect(indexChangingSpy).toHaveBeenCalledWith({
                        owner: tabs,
                        cancel: false,
                        oldIndex: 2,
                        newIndex: 0
                    });
                    expect(indexChangeSpy).toHaveBeenCalledWith(0);
                    expect(itemChangeSpy).toHaveBeenCalledWith({
                        owner: tabs,
                        oldItem: tabItems[2],
                        newItem: tabItems[0]
                    });

                    expect(indexChangingSpy).toHaveBeenCalledTimes(2);
                    expect(indexChangeSpy).toHaveBeenCalledTimes(2);
                    expect(itemChangeSpy).toHaveBeenCalledTimes(2);
                }));

        });
    });
    describe('', () => {
        let fixture;
        let tabs;
        let tabItems;
        let headers;
        let actualHeadersContainer;

        beforeEach(waitForAsync(() => {
            fixture = TestBed.createComponent(TabsWithPrefixSuffixTestComponent);
            fixture.detectChanges();
            tabs = fixture.componentInstance.tabs;
            tabItems = tabs.items.toArray();
            headers = tabItems.map(item => item.headerComponent.nativeElement);
            actualHeadersContainer = fixture.debugElement.query(By.css('.' + headerScrollCssClass)).nativeNode;
        }));

        it('show tabs prefix and suffix properly.', () => {
            const header0Elements = headers[0].children;
            expect(header0Elements[0].localName).toBe('span');
            expect(header0Elements[0].innerText).toBe('Test:');
            expect(header0Elements[1].children[0].localName).toBe('igx-icon');
            expect(header0Elements[1].children[0].innerText).toBe('library_music');
            expect(header0Elements[1].children[1].localName).toBe('span');
            expect(header0Elements[1].children[1].innerText).toBe('Tab 1');
            expect(header0Elements[2].localName).toBe('igx-icon');
            expect(header0Elements[2].innerText).toBe('close');

            const header1Elements = headers[1].children;
            expect(header1Elements[0].localName).toBe('span');
            expect(header1Elements[0].innerText).toBe('Test:');
            expect(header1Elements[1].children[0].localName).toBe('igx-icon');
            expect(header1Elements[1].children[0].innerText).toBe('video_library');
            expect(header1Elements[1].children[1].localName).toBe('span');
            expect(header1Elements[1].children[1].innerText).toBe('Tab 2');

            const header2Elements = headers[2].children;
            expect(header2Elements[0].children[0].localName).toBe('igx-icon');
            expect(header2Elements[0].children[0].innerText).toBe('library_books');
            expect(header2Elements[0].children[1].localName).toBe('span');
            expect(header2Elements[0].children[1].innerText).toBe('Tab 3');
            expect(header2Elements[1].localName).toBe('igx-icon');
            expect(header2Elements[1].innerText).toBe('close');
        });

        it('tabAlignment is set to "start" by default.', () => {
            expect(tabs.tabAlignment).toBe(IgxTabsAlignment.start);
            expect(actualHeadersContainer).toBeTruthy();
            expect(actualHeadersContainer.classList.contains(headerScrollCssClass + '--start')).toBeTruthy();
        });

        it('tabAlignment changes in runtime are properly applied.', () => {
            tabs.tabAlignment = IgxTabsAlignment.justify;
            fixture.detectChanges();

            expect(tabs.tabAlignment).toBe(IgxTabsAlignment.justify);
            expect(actualHeadersContainer.classList.contains(headerScrollCssClass + '--justify')).toBeTruthy();

            tabs.tabAlignment = IgxTabsAlignment.end;
            fixture.detectChanges();

            expect(tabs.tabAlignment).toBe(IgxTabsAlignment.end);
            expect(actualHeadersContainer.classList.contains(headerScrollCssClass + '--end')).toBeTruthy();
        });

        it('aligns tab headers properly when tabAlignment="justify".', async () => {
            tabs.tabAlignment = IgxTabsAlignment.justify;
            fixture.detectChanges();
            await wait(200);

            const diffs: number[] = [];
            const expectedWidth = Math.round(actualHeadersContainer.offsetWidth / tabItems.length);
            headers.map((elem) => diffs.push(elem.offsetWidth - expectedWidth));
            const result = diffs.reduce((a, b) => a - b);
            expect(result).toBeLessThan(3);
        });

        it('aligns tab headers properly when tabAlignment="center".', async () => {
            tabs.tabAlignment = IgxTabsAlignment.center;
            fixture.detectChanges();
            await wait(200);
            expect(actualHeadersContainer.classList.contains(headerScrollCssClass + '--center')).toBeTruthy();

            const widths = [];
            headers.map((elem) => {
                widths.push(elem.offsetWidth);
            });

            const result = widths.reduce((a, b) => a + b);
            const noTabsAreaWidth = actualHeadersContainer.offsetWidth - result;
            const offsetRight = actualHeadersContainer.offsetWidth - headers[2].offsetLeft - headers[2].offsetWidth;

            expect(Math.round(noTabsAreaWidth / 2) - headers[0].offsetLeft).toBeLessThan(3);
            expect(offsetRight - headers[0].offsetLeft).toBeGreaterThanOrEqual(0);
            expect(offsetRight - headers[0].offsetLeft).toBeLessThan(3);
            expect(Math.abs(150 - widths[0])).toBeLessThan(3);
            expect(Math.abs(113 - widths[1])).toBeLessThan(3);
            expect(Math.abs(104 - widths[2])).toBeLessThan(3);
        });

        it('aligns tab headers properly when tabAlignment="start".', async () => {
            tabs.tabAlignment = IgxTabsAlignment.start;
            fixture.detectChanges();
            await wait(200);

            const widths = [];
            headers.map((elem) => {
                widths.push(elem.offsetWidth);
            });

            const result = widths.reduce((a, b) => a + b);
            const noTabsAreaWidth = actualHeadersContainer.offsetWidth - result;
            const offsetRight = actualHeadersContainer.offsetWidth - headers[2].offsetLeft - headers[2].offsetWidth;

            expect(headers[0].offsetLeft).toBe(0);
            expect(offsetRight - noTabsAreaWidth).toBeGreaterThanOrEqual(0);
            expect(offsetRight - noTabsAreaWidth).toBeLessThan(3);
            expect(Math.abs(150 - widths[0])).toBeLessThan(3);
            expect(Math.abs(113 - widths[1])).toBeLessThan(3);
            expect(Math.abs(104 - widths[2])).toBeLessThan(3);
        });

        it('aligns tab headers properly when tabAlignment="end".', async () => {
            tabs.tabAlignment = IgxTabsAlignment.end;
            fixture.detectChanges();
            await wait(200);

            const widths = [];
            headers.map((elem) => {
                widths.push(elem.offsetWidth);
            });

            const result = widths.reduce((a, b) => a + b);
            const noTabsAreaWidth = actualHeadersContainer.offsetWidth - result;
            const offsetRight = actualHeadersContainer.offsetWidth - headers[2].offsetLeft - headers[2].offsetWidth;

            expect(offsetRight).toBe(0);
            expect(headers[0].offsetLeft - noTabsAreaWidth).toBeGreaterThanOrEqual(0);
            expect(headers[0].offsetLeft - noTabsAreaWidth).toBeLessThan(3);
            expect(Math.abs(150 - widths[0])).toBeLessThan(3);
            expect(Math.abs(113 - widths[1])).toBeLessThan(3);
            expect(Math.abs(104 - widths[2])).toBeLessThan(3);
        });

        it('should hide scroll buttons if visible when alignment is set to "justify".', async () => {
            fixture.componentInstance.wrapperDiv.nativeElement.style.width = '360px';
            fixture.detectChanges();
            await wait(200);

            const leftScrollButton = tabs.headerContainer.nativeElement.children[0];
            const rightScrollButton = tabs.headerContainer.nativeElement.children[2];
            expect(leftScrollButton.clientWidth).toBeTruthy();
            expect(rightScrollButton.clientWidth).toBeTruthy();

            tabs.tabAlignment = IgxTabsAlignment.justify;
            fixture.detectChanges();
            await wait(500);

            expect(leftScrollButton.clientWidth).toBeFalsy();
            expect(rightScrollButton.clientWidth).toBeFalsy();
        });

        for (const alignment of [IgxTabsAlignment.start, IgxTabsAlignment.justify]) {
            it(`should truncate a long header label within the bounds of the header (${alignment})`, async () => {
                tabs.tabAlignment = alignment;
                const label = headers[1].querySelector('[igxTabHeaderLabel]');
                label.textContent = `Long header ${'Supercalifragilisticexpialidocious'.repeat(4)} text`;
                fixture.detectChanges();
                await wait(200);

                const headerRect = headers[1].getBoundingClientRect();
                const labelRect = label.getBoundingClientRect();
                const lineHeight = headers[2].querySelector('[igxTabHeaderLabel]').getBoundingClientRect().height;

                expect(headerRect.width).toBeLessThanOrEqual(360);
                expect(labelRect.left).toBeGreaterThanOrEqual(headerRect.left);
                expect(labelRect.right).toBeLessThanOrEqual(headerRect.right);
                expect(labelRect.height).toBeLessThanOrEqual(lineHeight * 2 + 1);
                expect(label.scrollHeight).toBeGreaterThan(label.clientHeight);
            });
        }

        it('should not wrap the prefix next to a long header label', async () => {
            const prefix = headers[1].querySelector('[igxPrefix]');
            headers[1].querySelector('[igxTabHeaderLabel]').textContent =
                'A long tab header label that does not fit on a single line of the header';
            fixture.detectChanges();
            await wait(200);

            const range = document.createRange();
            range.selectNodeContents(prefix);
            expect(range.getClientRects().length).toBe(1);
        });

        for (const slot of ['prefix', 'suffix'] as const) {
            it(`should keep a long ${slot} within the bounds of the header`, async () => {
                const label = headers[1].querySelector('[igxTabHeaderLabel]');
                let element = headers[1].querySelector('[igxPrefix]');
                if (slot === 'suffix') {
                    // The second header has no suffix in the test component
                    element.textContent = '';
                    element = document.createElement('span');
                    element.setAttribute('igxSuffix', '');
                    headers[1].appendChild(element);
                }
                element.textContent = `Long${'x'.repeat(80)}${slot}`;
                fixture.detectChanges();
                await wait(200);

                const headerRect = headers[1].getBoundingClientRect();
                for (const el of [element, label]) {
                    const rect = el.getBoundingClientRect();
                    expect(rect.left).toBeGreaterThanOrEqual(headerRect.left);
                    expect(rect.right).toBeLessThanOrEqual(headerRect.right);
                }
                const range = document.createRange();
                range.selectNodeContents(label);
                expect(range.getClientRects().length).toBe(1);
            });
        }

        it('should keep the size of an icon suffix next to a short header label', async () => {
            headers[2].querySelector('[igxTabHeaderLabel]').textContent = 'A';
            fixture.detectChanges();
            await wait(200);

            const icon = headers[2].querySelector('[igxSuffix]').getBoundingClientRect();
            expect(icon.width).toBeCloseTo(icon.height, 0);
        });
    });

    it('should hide scroll buttons when no longer needed after deleting tabs.', async () => {
        const fixture = TestBed.createComponent(TabsContactsComponent);
        const tabs = fixture.componentInstance.tabs;
        fixture.componentInstance.wrapperDiv.nativeElement.style.width = '260px';
        fixture.detectChanges();

        const rightScrollButton = tabs.headerContainer.nativeElement.children[2];
        const leftScrollButton = tabs.headerContainer.nativeElement.children[0];
        expect(leftScrollButton.clientWidth).toBeTruthy();
        expect(rightScrollButton.clientWidth).toBeTruthy();

        fixture.componentInstance.contacts.splice(0, 1);
        fixture.detectChanges();
        await wait();

        expect(leftScrollButton.clientWidth).toBeFalsy();
        expect(rightScrollButton.clientWidth).toBeFalsy();
    });

    it('should scroll back from the focused header after the browser scrolls it into view.', async () => {
        const fixture = TestBed.createComponent(TabsContactsComponent);
        const tabs = fixture.componentInstance.tabs;
        const viewPort = tabs.viewPort.nativeElement;
        fixture.componentInstance.wrapperDiv.nativeElement.style.width = '260px';
        viewPort.style.scrollBehavior = 'auto';
        fixture.detectChanges();
        await wait();

        tabs.scrollNextButton.nativeElement.click();
        tabs.scrollNextButton.nativeElement.click();
        await wait();
        expect(viewPort.scrollLeft).toBeGreaterThan(0);

        // Moving focus with Tab lets the browser scroll the selected first header into view.
        const firstHeader = tabs.items.first.headerComponent.nativeElement;
        firstHeader.focus();
        await wait();
        expect(document.activeElement).toBe(firstHeader);
        expect(viewPort.scrollLeft).toBe(0);
        expect(tabs.scrollPrevButton.nativeElement.disabled).toBe(true);

        tabs.scrollPrevButton.nativeElement.click();
        await wait();
        expect(viewPort.scrollLeft).toBe(0);
    });

    it('should scroll forward from the focused last header after the browser scrolls it into view.', async () => {
        const fixture = TestBed.createComponent(TabsContactsComponent);
        const tabs = fixture.componentInstance.tabs;
        const viewPort = tabs.viewPort.nativeElement;
        fixture.componentInstance.wrapperDiv.nativeElement.style.width = '260px';
        viewPort.style.scrollBehavior = 'auto';
        fixture.detectChanges();
        // The header widths change when the theme font loads.
        await document.fonts.ready;
        await wait();
        const prevButton = tabs.scrollPrevButton.nativeElement;
        const nextButton = tabs.scrollNextButton.nativeElement;

        tabs.selectedIndex = tabs.items.length - 1;
        fixture.detectChanges();
        await wait();
        expect(viewPort.scrollLeft).toBeGreaterThan(0);

        while (!prevButton.disabled) {
            prevButton.click();
        }
        await wait();
        expect(viewPort.scrollLeft).toBe(0);

        // Moving focus with Tab lets the browser scroll the selected last header into view.
        const lastHeader = tabs.items.last.headerComponent.nativeElement;
        lastHeader.focus();
        await wait();
        expect(document.activeElement).toBe(lastHeader);
        const focusedScrollLeft = viewPort.scrollLeft;
        expect(focusedScrollLeft).toBeGreaterThan(0);
        expect(tabs.offset).toBe(focusedScrollLeft);
        expect(prevButton.disabled).toBeFalse();

        nextButton.click();
        await wait();
        expect(viewPort.scrollLeft).toBeGreaterThanOrEqual(focusedScrollLeft);

        const beforePrev = viewPort.scrollLeft;
        prevButton.click();
        await wait();
        expect(viewPort.scrollLeft).toBeLessThan(beforePrev);
    });

    it('should scroll back from the focused header after the browser centers it.', async () => {
        const fixture = TestBed.createComponent(TabsContactsComponent);
        const tabs = fixture.componentInstance.tabs;
        const viewPort = tabs.viewPort.nativeElement;
        fixture.componentInstance.wrapperDiv.nativeElement.style.width = '260px';
        viewPort.style.scrollBehavior = 'auto';
        fixture.detectChanges();
        // The header widths change when the theme font loads.
        await document.fonts.ready;
        await wait();
        const prevButton = tabs.scrollPrevButton.nativeElement;
        const nextButton = tabs.scrollNextButton.nativeElement;

        while (!nextButton.disabled) {
            nextButton.click();
        }
        await wait();
        const endScrollLeft = viewPort.scrollLeft;

        // Safari scrolls a focused header that is out of view to the center after focusin,
        // in place of the scroll of the tabs, instead of to the nearest edge.
        const secondHeader = tabs.items.get(1).headerComponent.nativeElement;
        secondHeader.focus();
        const centered = Math.round(secondHeader.offsetLeft - (viewPort.offsetWidth - secondHeader.offsetWidth) / 2);
        expect(centered).toBeGreaterThan(0);
        expect(centered).toBeLessThan(endScrollLeft);
        viewPort.scrollLeft = centered;

        await wait(50);
        expect(viewPort.scrollLeft).toBe(tabs.offset);
        expect(tabs.offset).toBe(secondHeader.offsetLeft);

        prevButton.click();
        await wait();
        expect(viewPort.scrollLeft).toBeLessThan(secondHeader.offsetLeft);
    });

    it('should scroll back from the focused header after the browser centers it with smooth scrolling.', async () => {
        const fixture = TestBed.createComponent(TabsContactsComponent);
        const tabs = fixture.componentInstance.tabs;
        const viewPort = tabs.viewPort.nativeElement;
        fixture.componentInstance.wrapperDiv.nativeElement.style.width = '260px';
        fixture.detectChanges();
        // The header widths change when the theme font loads.
        await document.fonts.ready;
        await wait();
        // The theme scrolls the headers smoothly.
        expect(getComputedStyle(viewPort).scrollBehavior).toBe('smooth');
        const prevButton = tabs.scrollPrevButton.nativeElement;
        const nextButton = tabs.scrollNextButton.nativeElement;

        while (!nextButton.disabled) {
            nextButton.click();
        }
        await waitUntil(() => viewPort.scrollLeft === tabs.offset);

        // With smooth scrolling, Safari can start its scroll to the center of a focused header that is
        // out of view after the next frame, and that scroll lasts for several frames.
        const secondHeader = tabs.items.get(1).headerComponent.nativeElement;
        secondHeader.focus();
        const centered = Math.round(secondHeader.offsetLeft - (viewPort.offsetWidth - secondHeader.offsetWidth) / 2);
        expect(centered).toBeGreaterThan(0);
        requestAnimationFrame(() => requestAnimationFrame(() => viewPort.scrollTo({ left: centered, behavior: 'smooth' })));
        await wait(100);

        await waitUntil(() => tabs.offset === secondHeader.offsetLeft && viewPort.scrollLeft === tabs.offset);
        expect(tabs.offset).toBe(secondHeader.offsetLeft);
        expect(viewPort.scrollLeft).toBe(tabs.offset);

        prevButton.click();
        await waitUntil(() => viewPort.scrollLeft < secondHeader.offsetLeft);
        expect(viewPort.scrollLeft).toBeLessThan(secondHeader.offsetLeft);
    });

    it('should not scroll the headers when a press focuses a control in a header that is partly out of view.', async () => {
        const fixture = TestBed.createComponent(TabsContactsComponent);
        const tabs = fixture.componentInstance.tabs;
        const viewPort = tabs.viewPort.nativeElement;
        fixture.componentInstance.wrapperDiv.nativeElement.style.width = '260px';
        viewPort.style.scrollBehavior = 'auto';
        fixture.detectChanges();
        await document.fonts.ready;
        await wait();

        const header = tabs.items.get(1).headerComponent.nativeElement;
        const control = document.createElement('button');
        control.type = 'button';
        control.style.width = '12px';
        control.style.height = '12px';
        control.style.padding = '0';
        header.append(control);
        await wait();

        // The start of the header is out of view and the control at its end is in view.
        tabs.offset = header.offsetLeft + 40;
        viewPort.scrollLeft = tabs.offset;
        await wait();
        expect(viewPort.scrollLeft).toBe(tabs.offset);
        const offset = tabs.offset;

        // A press focuses the control under the pointer in the same task. Scrolling the headers
        // then would move the control away from the pointer before the release.
        control.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
        control.focus();
        await wait();

        expect(document.activeElement).toBe(control);
        expect(tabs.offset).toBe(offset);
        expect(viewPort.scrollLeft).toBe(offset);
        const controlRect = control.getBoundingClientRect();
        const viewPortRect = viewPort.getBoundingClientRect();
        expect(controlRect.left).toBeGreaterThanOrEqual(viewPortRect.left - 1);
        expect(controlRect.right).toBeLessThanOrEqual(viewPortRect.right + 1);
    });

    it('should keep a focused SVG control at the end of a header wider than the viewport in view.', async () => {
        const fixture = TestBed.createComponent(TabsContactsComponent);
        const tabs = fixture.componentInstance.tabs;
        const viewPort = tabs.viewPort.nativeElement;
        fixture.componentInstance.wrapperDiv.nativeElement.style.width = '260px';
        viewPort.style.scrollBehavior = 'auto';
        fixture.detectChanges();
        await wait();

        const header = tabs.items.first.headerComponent.nativeElement;
        const label = document.createElement('span');
        label.style.whiteSpace = 'nowrap';
        label.textContent = 'A tab whose label is far too long to fit into the header strip at all';
        const control = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        control.setAttribute('tabindex', '0');
        control.setAttribute('width', '16');
        control.setAttribute('height', '16');
        header.append(label, control);
        await wait(50);
        expect(header.offsetWidth).toBeGreaterThan(viewPort.offsetWidth);

        control.focus();
        await wait(50);

        expect(document.activeElement).toBe(control);
        const controlRect = control.getBoundingClientRect();
        const viewPortRect = viewPort.getBoundingClientRect();
        expect(controlRect.left).toBeGreaterThanOrEqual(viewPortRect.left - 1);
        expect(controlRect.right).toBeLessThanOrEqual(viewPortRect.right + 1);
        expect(tabs.offset).toBe(viewPort.scrollLeft);
    });

    it('should scroll back to the offset after the browser scrolls a focused header that is in place.', async () => {
        const fixture = TestBed.createComponent(TabsContactsComponent);
        const tabs = fixture.componentInstance.tabs;
        const viewPort = tabs.viewPort.nativeElement;
        fixture.componentInstance.wrapperDiv.nativeElement.style.width = '260px';
        viewPort.style.scrollBehavior = 'auto';
        fixture.detectChanges();
        await wait();

        const header = tabs.items.first.headerComponent.nativeElement;
        const label = document.createElement('span');
        label.style.whiteSpace = 'nowrap';
        label.textContent = 'A tab whose label is far too long to fit into the header strip at all';
        header.append(label);
        await wait(50);
        expect(header.offsetWidth).toBeGreaterThan(viewPort.offsetWidth);
        expect(tabs.offset).toBe(0);

        // Safari scrolls a focused element wider than the viewport after focusin,
        // also when the headers are already at the offset.
        header.focus();
        viewPort.scrollLeft = 40;

        await waitUntil(() => viewPort.scrollLeft === 0);
        expect(viewPort.scrollLeft).toBe(0);
        expect(tabs.offset).toBe(0);
    });

    for (const dir of ['ltr', 'rtl']) {
        for (const scale of [1, 0.5]) {
            it(`should keep a focused control at the end of a header wider than the viewport in view (${dir}, scale ${scale})`, async () => {
                const fixture = TestBed.createComponent(TabsContactsComponent);
                const tabs = fixture.componentInstance.tabs;
                const viewPort = tabs.viewPort.nativeElement;
                const wrapper = fixture.componentInstance.wrapperDiv.nativeElement;
                wrapper.dir = dir;
                wrapper.style.width = '260px';
                // A scaled ancestor scales the client rects, but not the offsets and the scroll position
                wrapper.style.transform = `scale(${scale})`;
                wrapper.style.transformOrigin = '0 0';
                viewPort.style.scrollBehavior = 'auto';
                fixture.detectChanges();
                await wait();

                const header = tabs.items.first.headerComponent.nativeElement;
                const label = document.createElement('span');
                label.style.whiteSpace = 'nowrap';
                label.textContent = 'A tab whose label is far too long to fit into the header strip at all';
                const control = document.createElement('button');
                control.type = 'button';
                control.textContent = 'Close';
                header.append(label, control);
                await wait(50);
                expect(header.offsetWidth).toBeGreaterThan(viewPort.offsetWidth);

                control.focus();
                await wait(50);

                const controlRect = control.getBoundingClientRect();
                const viewPortRect = viewPort.getBoundingClientRect();
                expect(controlRect.left).toBeGreaterThanOrEqual(viewPortRect.left - 1);
                expect(controlRect.right).toBeLessThanOrEqual(viewPortRect.right + 1);
                expect(tabs.offset).toBe(Math.abs(viewPort.scrollLeft));
                expect(tabs.scrollPrevButton.nativeElement.disabled).toBe(false);
            });

            it(`should keep a focused shadow-root control in view (${dir}, scale ${scale})`, async () => {
                const fixture = TestBed.createComponent(TabsContactsComponent);
                const tabs = fixture.componentInstance.tabs;
                const viewPort = tabs.viewPort.nativeElement;
                const wrapper = fixture.componentInstance.wrapperDiv.nativeElement;
                wrapper.dir = dir;
                wrapper.style.width = '260px';
                wrapper.style.transform = `scale(${scale})`;
                wrapper.style.transformOrigin = '0 0';
                viewPort.style.scrollBehavior = 'auto';
                fixture.detectChanges();
                await wait();

                const header = tabs.items.first.headerComponent.nativeElement;
                const label = document.createElement('span');
                label.style.whiteSpace = 'nowrap';
                label.textContent = 'A tab whose label is far too long to fit into the header strip at all';
                const control = document.createElement('button');
                control.type = 'button';
                control.textContent = 'Close';
                const shadowHost = document.createElement('span');
                shadowHost.style.display = 'contents';
                const shadowRoot = shadowHost.attachShadow({ mode: 'open' });
                shadowRoot.append(control);
                header.append(label, shadowHost);
                await wait(50);
                expect(header.offsetWidth).toBeGreaterThan(viewPort.offsetWidth);

                control.focus();
                await wait(50);

                expect(shadowRoot.activeElement).toBe(control);
                const controlRect = control.getBoundingClientRect();
                const viewPortRect = viewPort.getBoundingClientRect();
                expect(controlRect.left).toBeGreaterThanOrEqual(viewPortRect.left - 1);
                expect(controlRect.right).toBeLessThanOrEqual(viewPortRect.right + 1);
                expect(tabs.offset).toBe(Math.abs(viewPort.scrollLeft));
                expect(tabs.scrollPrevButton.nativeElement.disabled).toBe(false);
            });
        }
    }

    it('should scroll back to the start of the last header after a control at its end is focused.', async () => {
        const fixture = TestBed.createComponent(TabsContactsComponent);
        const tabs = fixture.componentInstance.tabs;
        const viewPort = tabs.viewPort.nativeElement;
        fixture.componentInstance.wrapperDiv.nativeElement.style.width = '260px';
        viewPort.style.scrollBehavior = 'auto';
        fixture.detectChanges();
        await wait();

        const lastHeader = tabs.items.last.headerComponent.nativeElement;
        const label = document.createElement('span');
        label.style.whiteSpace = 'nowrap';
        label.textContent = 'A tab whose label is far too long to fit into the header strip at all';
        const control = document.createElement('button');
        control.type = 'button';
        control.textContent = 'Close';
        lastHeader.append(label, control);
        await wait(50);
        expect(lastHeader.offsetWidth).toBeGreaterThan(viewPort.offsetWidth);

        control.focus();
        await wait(50);
        const lastHeaderStart = lastHeader.offsetLeft;
        expect(tabs.offset).toBeGreaterThan(lastHeaderStart);

        tabs.scrollPrevButton.nativeElement.click();
        await wait();
        expect(tabs.offset).toBe(lastHeaderStart);
        expect(viewPort.scrollLeft).toBe(lastHeaderStart);
    });

    describe('IgxTabs RTL', () => {
        let fix;
        let tabs;
        let tabItems;
        let headers;

        beforeEach(() => {
            document.body.dir = 'rtl';
            fix = TestBed.createComponent(TabsRtlComponent);
            tabs = fix.componentInstance.tabs;
            fix.detectChanges();
            tabItems = tabs.items.toArray();
            headers = tabItems.map(item => item.headerComponent.nativeElement);
        });

        it('should position scroll buttons properly', () => {
            fix.componentInstance.wrapperDiv.nativeElement.style.width = '300px';
            fix.detectChanges();

            const scrollNextButton = fix.componentInstance.tabs.scrollNextButton;
            const scrollPrevButton = fix.componentInstance.tabs.scrollPrevButton;
            expect(scrollNextButton.nativeElement.offsetLeft).toBeLessThan(scrollPrevButton.nativeElement.offsetLeft);
        });

        it('should select next tab when left arrow is pressed and previous tab when right arrow is pressed', fakeAsync(() => {
            tick(100);
            fix.detectChanges();
            headers = tabs.items.map(item => item.headerComponent.nativeElement);

            headers[0].focus();
            headers[0].dispatchEvent(KEY_LEFT_EVENT);
            tick(200);
            fix.detectChanges();
            expect(tabs.selectedIndex).toBe(1);

            headers[1].dispatchEvent(KEY_LEFT_EVENT);
            tick(200);
            fix.detectChanges();
            expect(tabs.selectedIndex).toBe(2);

            headers[2].dispatchEvent(KEY_LEFT_EVENT);
            tick(200);
            fix.detectChanges();
            expect(tabs.selectedIndex).toBe(3);

            headers[0].dispatchEvent(KEY_RIGHT_EVENT);
            tick(200);
            fix.detectChanges();
            expect(tabs.selectedIndex).toBe(8);

            headers[8].dispatchEvent(KEY_RIGHT_EVENT);
            tick(200);
            fix.detectChanges();
            expect(tabs.selectedIndex).toBe(7);
        }));
    });
});

describe('IgxTabs zoneless change detection', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [
                NoopAnimationsModule,
                BasicTabsComponent,
                ZonelessTabsCollectionComponent
            ],
            providers: [provideZonelessChangeDetection()]
        });
    });

    it('should render the initially selected tab panel without zone.js', async () => {
        const fixture = TestBed.createComponent(BasicTabsComponent);
        fixture.detectChanges();
        await Promise.resolve();
        await fixture.whenStable();

        const tabs: IgxTabsComponent = fixture.componentInstance.tabs;
        const firstHeader = fixture.debugElement.query(By.directive(IgxTabHeaderComponent)).nativeElement;

        expect(tabs.selectedIndex).toBe(0);
        expect(tabs.selectedItem.selected).toBeTrue();
        expect(firstHeader.classList.contains('igx-tabs__header-item--selected')).toBeTrue();
    });

    it('should render a tab selected from code without zone.js', async () => {
        const fixture = TestBed.createComponent(ZonelessTabsCollectionComponent);
        fixture.detectChanges();
        await Promise.resolve();
        await fixture.whenStable();

        const tabs = fixture.componentInstance.tabsComponent;
        tabs.selectedIndex = 2;
        await fixture.whenStable();

        const headers = fixture.debugElement.queryAll(By.directive(IgxTabHeaderComponent));

        expect(headers[0].nativeElement.classList.contains('igx-tabs__header-item--selected')).toBeFalse();
        expect(headers[2].nativeElement.classList.contains('igx-tabs__header-item--selected')).toBeTrue();
    });

    it('should keep the same selected index when the tab collection changes but the index is still valid, without zone.js', async () => {
        const fixture = TestBed.createComponent(ZonelessTabsCollectionComponent);
        fixture.detectChanges();
        await Promise.resolve();
        await fixture.whenStable();

        const tabs = fixture.componentInstance.tabsComponent;
        expect(tabs.selectedIndex).toBe(0);

        // Removing the selected tab leaves the previous index (0) valid but no item selected.
        fixture.componentInstance.removeSelectedTab();
        await fixture.whenStable();

        const selectedHeader = fixture.debugElement.queryAll(By.directive(IgxTabHeaderComponent))[0].nativeElement;

        expect(tabs.items.length).toBe(3);
        expect(tabs.selectedIndex).toBe(0);
        expect(selectedHeader.classList.contains('igx-tabs__header-item--selected')).toBeTrue();
    });

    it('should select the last tab when the previous selected index is out of range, without zone.js', async () => {
        const fixture = TestBed.createComponent(ZonelessTabsCollectionComponent);
        fixture.componentInstance.startIndex.set(3);
        fixture.detectChanges();
        await Promise.resolve();
        await fixture.whenStable();

        const tabs = fixture.componentInstance.tabsComponent;
        expect(tabs.selectedIndex).toBe(3);

        fixture.componentInstance.shrinkToFirstTab();
        await fixture.whenStable();

        const selectedHeader = fixture.debugElement.queryAll(By.directive(IgxTabHeaderComponent))[0].nativeElement;

        expect(tabs.items.length).toBe(1);
        expect(tabs.selectedIndex).toBe(0);
        expect(selectedHeader.classList.contains('igx-tabs__header-item--selected')).toBeTrue();
    });
});


