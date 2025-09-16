"use strict";

import powerbi from "powerbi-visuals-api";
import { FormattingSettingsService } from "powerbi-visuals-utils-formattingmodel";
import "./../style/visual.less";

import VisualConstructorOptions = powerbi.extensibility.visual.VisualConstructorOptions;
import VisualUpdateOptions = powerbi.extensibility.visual.VisualUpdateOptions;
import IVisual = powerbi.extensibility.visual.IVisual;
import DialogAction = powerbi.DialogAction;

import { VisualFormattingSettingsModel } from "./settings";
import { ReactSliderWrapper } from "./ReactWrapper";
import { DatePickerDialog, DatePickerDialogResult } from "./DatePickerDialog";

export class Visual implements IVisual {
    private target: HTMLElement;
    private formattingSettings: VisualFormattingSettingsModel;
    private formattingSettingsService: FormattingSettingsService;
    private host: powerbi.extensibility.visual.IVisualHost;  // 🔑 keep host reference

    // 🔑 persist user-selected dates
    private dataMinDate: Date | null = null;  // Min date from data (slider bounds)
    private dataMaxDate: Date | null = null;  // Max date from data (slider bounds)
    private lastPreset: string | null = null;
    private reactSliderWrapper: ReactSliderWrapper | null = null;

    // Track the actual selected dates for filtering (separate from slider state)
    private selectedMinDate: Date | null = null;
    private selectedMaxDate: Date | null = null;

    // Reference to current data source for universal filtering
    private currentDataSource: powerbi.DataViewMetadataColumn | null = null;

    constructor(options: VisualConstructorOptions) {
        this.target = options.element;
        this.host = options.host;   // ✅ store host
        this.formattingSettingsService = new FormattingSettingsService();
        this.formattingSettings = new VisualFormattingSettingsModel();
    }

    public update(options: VisualUpdateOptions): void {

        if (options.dataViews && options.dataViews[0]) {
            this.formattingSettings =
                this.formattingSettingsService.populateFormattingSettingsModel(
                    VisualFormattingSettingsModel,
                    options.dataViews[0]
                );

            const selectedPreset = String(this.formattingSettings.presetsCard.preset.value);
            const selectedStyle = this.formattingSettings.presetsCard.selectionStyle.value;
            const dataView = options.dataViews[0];
            const category = dataView.categorical?.categories?.[0];

            if (category && category.values && category.values.length > 0) {
                // Parse values to Date[]
                const parsedDates: Date[] = category.values
                    .map(v => this.parseToDate(v))
                    .filter((d): d is Date => d !== null && !isNaN(d.getTime()));

                if (parsedDates.length > 0) {
                    let minDate = new Date(Math.min(...parsedDates.map(d => d.getTime())));
                    let maxDate = new Date(Math.max(...parsedDates.map(d => d.getTime())));

                    // Apply preset logic
                    const now = new Date();
                    switch (selectedPreset) {
                        case "thisMonth":
                            minDate = new Date(now.getFullYear(), now.getMonth(), 1);
                            maxDate = new Date();
                            break;
                        case "lastMonth":
                            minDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
                            maxDate = new Date(now.getFullYear(), now.getMonth(), 0);
                            break;
                        case "last7Days":
                            minDate = new Date();
                            minDate.setDate(now.getDate() - 7);
                            maxDate = now;
                            break;
                        case "last30Days":
                            minDate = new Date();
                            minDate.setDate(now.getDate() - 30);
                            maxDate = now;
                            break;
                        default:
                            // use actual min/max from data
                            break;
                    }

                    // Strip times
                    minDate.setHours(0, 0, 0, 0);
                    maxDate.setHours(23, 59, 59, 999);

                    // Only reset dates when preset changes, not on every re-render
                    if (this.lastPreset !== selectedPreset) {
                        this.dataMinDate = minDate;
                        this.dataMaxDate = maxDate;
                        this.selectedMinDate = minDate;
                        this.selectedMaxDate = maxDate;
                        this.lastPreset = selectedPreset;
                    } else {
                        // If no preset change, ensure we have valid dates but don't override user selection
                        if (!this.dataMinDate || !this.dataMaxDate) {
                            this.dataMinDate = minDate;
                            this.dataMaxDate = maxDate;
                        }
                        // Only set selected dates if they don't exist
                        if (!this.selectedMinDate || !this.selectedMaxDate) {
                            this.selectedMinDate = minDate;
                            this.selectedMaxDate = maxDate;
                        }
                    }

                    // ✅ Apply filter to report (derive table/column from bound field)
                    if (this.dataMinDate && this.dataMaxDate) {
                        // Store the data source for universal filtering
                        this.currentDataSource = category.source;

                        // Use selected dates for filtering if they exist, otherwise use data dates
                        const filterMinDate = this.selectedMinDate || this.dataMinDate;
                        const filterMaxDate = this.selectedMaxDate || this.dataMaxDate;

                        this.applyDateFilter(category.source, filterMinDate, filterMaxDate);

                        // Display
                        const formatDate = (date: Date) =>
                            date.toLocaleDateString("en-GB", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric"
                            });

                        this.renderDateCard(this.dataMinDate,
                            this.dataMaxDate,
                            formatDate(this.dataMinDate),
                            formatDate(this.dataMaxDate),
                            category.source);
                    }
                } else {
                    this.renderMessage("No valid dates found");
                }
            } else {
                this.renderMessage("Please select a Date field");
            }
        } else {
            this.renderMessage("No data available");
        }
    }

    // 🔑 Centralized method to update dates and apply filter
    private updateSelectedDates(minDate: Date, maxDate: Date, source?: powerbi.DataViewMetadataColumn): void {
        this.selectedMinDate = minDate;
        this.selectedMaxDate = maxDate;

        // Use provided source or current data source
        const dataSource = source || this.currentDataSource;
        if (dataSource) {
            this.applyDateFilter(dataSource, minDate, maxDate);
        }

        // Date display is now handled by React Day Picker component

        // Update slider if it exists
        if (this.reactSliderWrapper) {
            this.reactSliderWrapper.updateDates(minDate, maxDate);
        }
    }

    // 🔑 Apply JSON filter to whole report
    private applyDateFilter(source: powerbi.DataViewMetadataColumn, minDate: Date, maxDate: Date): void {
        const { tableName, columnName } = this.extractTableAndColumn(source);


        // Ensure dates are properly formatted
        const minDateStr = minDate.toISOString();
        const maxDateStr = maxDate.toISOString();

        // Use advanced filter for date ranges
        const advancedFilter: powerbi.IFilter = {
            $schema: "http://powerbi.com/product/schema#advanced",
            target: { table: tableName, column: columnName },
            logicalOperator: "And",
            conditions: [
                { operator: "GreaterThanOrEqual", value: minDateStr },
                { operator: "LessThanOrEqual", value: maxDateStr }
            ]
        };

        this.host.applyJsonFilter(
            advancedFilter,
            "general",
            "filter",
            powerbi.FilterAction.merge
        );
    }

    // Derive table and column reliably from metadata
    private extractTableAndColumn(source: powerbi.DataViewMetadataColumn): { tableName: string; columnName: string } {
        const queryName = source?.queryName || "";

        // Match formats like Table.Column
        let match = /^(?<table>[^\.\[]+)\.(?<column>.+)$/.exec(queryName);
        if (match?.groups) {
            return { tableName: match.groups.table, columnName: match.groups.column };
        }

        // Match formats like Table[Column]
        match = /^(?<table>[^\[]+)\[(?<column>[^\]]+)\]$/.exec(queryName);
        if (match?.groups) {
            return { tableName: match.groups.table, columnName: match.groups.column };
        }

        // Fallbacks: try explicit props if available
        const tableFallback = (source as any)?.table || "";
        const columnFallback = source?.displayName || queryName || "Date";
        return { tableName: tableFallback, columnName: columnFallback };
    }

    // 🔑 Robust parser supporting multiple formats
    private parseToDate(value: any): Date | null {
        if (value instanceof Date && !isNaN(value.getTime())) return value;

        // Numbers: epoch ms or Excel serial days
        if (typeof value === "number") {
            // Heuristic: small numbers likely Excel serial (days since 1899-12-30)
            if (value < 10_000_000_000) {
                const excelEpoch = new Date(Date.UTC(1899, 11, 30));
                const date = new Date(excelEpoch.getTime() + value * 24 * 60 * 60 * 1000);
                return isNaN(date.getTime()) ? null : date;
            }
            const d = new Date(value);
            return isNaN(d.getTime()) ? null : d;
        }

        if (typeof value === "string") {
            const trimmed = value.trim();

            // YYYY-MM-DD or YYYY/MM/DD
            let m = /^(\d{4})[-\/](\d{2})[-\/](\d{2})$/.exec(trimmed);
            if (m) {
                const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
                return isNaN(d.getTime()) ? null : d;
            }

            // DD/MM/YYYY
            m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
            if (m) {
                const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
                return isNaN(d.getTime()) ? null : d;
            }

            // Try native parser (handles ISO and many locales)
            const parsed = new Date(trimmed);
            return isNaN(parsed.getTime()) ? null : parsed;
        }

        return null;
    }


    private renderDateCard(
        minDate: Date,
        maxDate: Date,
        minDateStr: string,
        maxDateStr: string,
        source: powerbi.DataViewMetadataColumn
    ): void {
        this.target.innerHTML = "";

        const card = document.createElement("div");
        card.style.border = "1px solid #ccc";
        card.style.borderRadius = "8px";
        card.style.padding = "10px";
        card.style.textAlign = "center";
        card.style.background = "#f9f9f9";
        card.style.fontFamily = "Segoe UI, sans-serif";

        const title = document.createElement("div");
        title.textContent = "Mahaaya Date Range";
        title.style.fontWeight = "bold";
        title.style.marginBottom = "5px";
        card.appendChild(title);

        // ✅ Get formatting pane values
        const selectedStyle = this.formattingSettings.presetsCard.selectionStyle.value;
        const popupOnly = !!this.formattingSettings.presetsCard.toggleOption.value;

        if (popupOnly) {
            // Only show the dialog button when toggle is ON
            const calendarButton = document.createElement("button");
            calendarButton.textContent = "Open Calendar";
            calendarButton.style.marginTop = "10px";
            calendarButton.style.padding = "10px 14px";
            calendarButton.style.borderRadius = "10px";
            calendarButton.style.border = "1px solid #ccc";
            calendarButton.style.background = "#fff";
            calendarButton.style.cursor = "pointer";
            calendarButton.onclick = () => {
                this.openDatePickerDialog(
                    this.selectedMinDate || minDate,
                    this.selectedMaxDate || maxDate,
                    minDate,
                    maxDate
                );
            };
            card.appendChild(calendarButton);
        } else {
            // Render slider or inline calendar, based on selection style
            const rangeSliderContainer = document.createElement("div");
            rangeSliderContainer.className = "range-slider-container";

            if (this.reactSliderWrapper) {
                this.reactSliderWrapper.destroy();
            }

            this.reactSliderWrapper = new ReactSliderWrapper(rangeSliderContainer);

            this.reactSliderWrapper.render({
                minDate,
                maxDate,
                currentMinDate: this.selectedMinDate || minDate,
                currentMaxDate: this.selectedMaxDate || maxDate,
                onDateChange: (newMinDate: Date, newMaxDate: Date) => {
                    this.updateSelectedDates(newMinDate, newMaxDate, source);
                },
                formatDateForSlider: this.formatDateForSlider.bind(this),
                onOpenDialog: this.openDatePickerDialog.bind(this),
                datePickerType: selectedStyle,
            });

            card.appendChild(rangeSliderContainer);
        }

        this.target.appendChild(card);
    }


    private formatDateForSlider(date: Date): string {
        return date.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "2-digit"
        });
    }


    // Method to open Power BI dialog for date selection
    public openDatePickerDialog(fromDate: Date, toDate: Date, minDate: Date, maxDate: Date): void {
        // Check if dialog is allowed in current environment
        if (!this.host.hostCapabilities.allowModalDialog) {
            console.warn("Modal dialogs are not allowed in this environment");
            return;
        }

        const dialogActionsButtons = [DialogAction.OK, DialogAction.Cancel];

        const initialDialogState = {
            fromDate: fromDate,
            toDate: toDate,
            minDate: minDate,
            maxDate: maxDate
        };

        const position = {
            type: 0 // Center position
        };

        const size = { width: 800, height: 600 };
        const dialogOptions = {
            actionButtons: dialogActionsButtons,
            size: size,
            position: position,
            title: ""
        };

        this.host.openModalDialog(DatePickerDialog.id, dialogOptions, initialDialogState)
            .then(ret => this.handleDialogResult(ret))
            .catch(error => this.handleDialogError(error));
    }

    // Handle dialog result
    private handleDialogResult(result: powerbi.extensibility.visual.ModalDialogResult): void {
        if (result.actionId === DialogAction.OK || result.actionId === DialogAction.Close) {
            const resultState = result.resultState as DatePickerDialogResult;
            if (resultState && resultState.fromDate && resultState.toDate) {
                const selectedFromDate = new Date(resultState.fromDate);
                const selectedToDate = new Date(resultState.toDate);

                // Update selected dates and apply filter
                this.updateSelectedDates(selectedFromDate, selectedToDate);

            }
        }
    }

    // Handle dialog error
    private handleDialogError(error: any): void {
        console.error("Dialog error:", error);
    }

    private renderMessage(msg: string): void {
        this.target.innerHTML = "";
        const p = document.createElement("p");
        p.textContent = msg;
        p.style.color = "red";
        p.style.fontFamily = "Segoe UI, sans-serif";
        this.target.appendChild(p);
    }

    public getFormattingModel(): powerbi.visuals.FormattingModel {
        return this.formattingSettingsService.buildFormattingModel(this.formattingSettings);
    }
}
