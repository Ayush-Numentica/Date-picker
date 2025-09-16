import powerbi from "powerbi-visuals-api";
import DialogConstructorOptions = powerbi.extensibility.visual.DialogConstructorOptions;
import DialogAction = powerbi.DialogAction;
// React imports
import { createRoot } from 'react-dom/client';
import * as React from 'react';
import { format, parse, isValid } from "date-fns";
import { Calendar as CalendarIcon } from "lucide-react";

// Import the Calendar component
import { Calendar } from "../components/ui/calendar";

export class DatePickerDialog {
    static id = "DatePickerDialog";

    constructor(options: DialogConstructorOptions, initialState: object) {  
        const host = options.host;
        let pickedFromDate: Date | undefined;
        let pickedToDate: Date | undefined;
        
        const startFromDate = new Date(initialState['fromDate']);
        const startToDate = new Date(initialState['toDate']);
        const minDate = new Date(initialState['minDate']);
        const maxDate = new Date(initialState['maxDate']);
        const backgroundColor = (initialState as any)['backgroundColor'] || '#FFFFFF';
        
        // Initialize with provided dates
        pickedFromDate = startFromDate;
        pickedToDate = startToDate;
        
        // State for text inputs - using regular variables instead of React state
        let fromText = startFromDate ? format(startFromDate, "MM/dd/yyyy") : "";
        let toText = startToDate ? format(startToDate, "MM/dd/yyyy") : "";
        
        // Re-render function
        const reRender = () => {
            root.render(createDialogContent());
        };

        // Update temp dates when text inputs change
        const handleFromTextChange = (value: string) => {
            fromText = value;
            const parsed = parse(value, "MM/dd/yyyy", new Date());
            if (isValid(parsed)) {
                pickedFromDate = parsed;
                host.setResult({ fromDate: pickedFromDate, toDate: pickedToDate });
            }
            reRender();
        };

        const handleToTextChange = (value: string) => {
            toText = value;
            const parsed = parse(value, "MM/dd/yyyy", new Date());
            if (isValid(parsed)) {
                pickedToDate = parsed;
                host.setResult({ fromDate: pickedFromDate, toDate: pickedToDate });
            }
            reRender();
        };

        const handleCalendarSelect = (range: { from?: Date; to?: Date } | undefined) => {
            if (range) {
                pickedFromDate = range.from;
                pickedToDate = range.to;
                if (range.from) {
                    fromText = format(range.from, "MM/dd/yyyy");
                }
                if (range.to) {
                    toText = format(range.to, "MM/dd/yyyy");
                }
                host.setResult({ fromDate: pickedFromDate, toDate: pickedToDate });
                reRender();
            }
        };

        // Create dialog content function
        const createDialogContent = () => {
            return React.createElement(
                'div',
                {
                    style: {
                        padding: '14px',
                        fontFamily: 'Segoe UI, sans-serif',
                        maxWidth: '800px',
                        maxHeight: '100vh',
                        overflow: 'auto',
                        background: backgroundColor
                    }
                },
                [
                    // Header
                    React.createElement('div', {
                        key: 'header',
                        style: { marginBottom: '20px' }
                    }, [
                        React.createElement('h2', {
                            key: 'title',
                            style: { fontSize: '20px', fontWeight: '600', color: '#333', margin: '0 0 8px 0' }
                        }, 'Select Date Range')
                    ]),
                    
                    // Text inputs
                    React.createElement('div', {
                        key: 'inputs',
                        style: { marginBottom: '24px' }
                    }, [
                        React.createElement('div', {
                            key: 'input-container',
                            style: { display: 'flex', gap: '60px', justifyContent: 'center', marginBottom: '24px' }
                        }, [
                            React.createElement('div', { key: 'from-input' }, [
                                React.createElement('label', {
                                    key: 'from-label',
                                    style: { display: 'block', fontSize: '14px', fontWeight: '500', color: '#333', marginBottom: '8px' }
                                }, 'From Date'),
                                React.createElement('input', {
                                    key: 'from-field',
                                    type: 'text',
                                    value: fromText,
                                    onChange: (e: any) => handleFromTextChange(e.target.value),
                                    placeholder: 'MM/DD/YYYY',
                                    style: {
                                        width: '100%',
                                        padding: '8px 12px',
                                        border: '1px solid #d0d0d0',
                                        borderRadius: '6px',
                                        fontSize: '14px',
                                        fontFamily: 'Segoe UI, sans-serif'
                                    }
                                })
                            ]),
                            React.createElement('div', { key: 'to-input' }, [
                                React.createElement('label', {
                                    key: 'to-label',
                                    style: { display: 'block', fontSize: '14px', fontWeight: '500', color: '#333', marginBottom: '8px' }
                                }, 'To Date'),
                                React.createElement('input', {
                                    key: 'to-field',
                                    type: 'text',
                                    value: toText,
                                    onChange: (e: any) => handleToTextChange(e.target.value),
                                    placeholder: 'MM/DD/YYYY',
                                    style: {
                                        width: '100%',
                                        padding: '8px 12px',
                                        border: '1px solid #d0d0d0',
                                        borderRadius: '6px',
                                        fontSize: '14px',
                                        fontFamily: 'Segoe UI, sans-serif'
                                    }
                                })
                            ])
                        ])
                    ]),
                    
                    // Preset buttons
                    React.createElement('div', {
                        key: 'presets',
                        style: { display: 'flex', justifyContent: 'space-between', gap: '12px', marginBottom: '24px' }
                    }, [
                        React.createElement('button', {
                            key: 'today',
                            onClick: () => {
                                const today = new Date();
                                pickedFromDate = today;
                                pickedToDate = today;
                                fromText = format(today, "MM/dd/yyyy");
                                toText = format(today, "MM/dd/yyyy");
                                host.setResult({ fromDate: pickedFromDate, toDate: pickedToDate });
                                reRender();
                            },
                            style: {
                                flex: 1,
                                padding: '8px 16px',
                                border: '1px solid #0078d4',
                                borderRadius: '6px',
                                background: 'white',
                                color: '#0078d4',
                                fontSize: '14px',
                                fontWeight: '500',
                                cursor: 'pointer',
                                transition: 'all 0.2s ease'
                            }
                        }, 'Today'),
                        React.createElement('button', {
                            key: 'yesterday',
                            onClick: () => {
                                const yesterday = new Date();
                                yesterday.setDate(yesterday.getDate() - 1);
                                pickedFromDate = yesterday;
                                pickedToDate = yesterday;
                                fromText = format(yesterday, "MM/dd/yyyy");
                                toText = format(yesterday, "MM/dd/yyyy");
                                host.setResult({ fromDate: pickedFromDate, toDate: pickedToDate });
                                reRender();
                            },
                            style: {
                                flex: 1,
                                padding: '8px 16px',
                                border: '1px solid #0078d4',
                                borderRadius: '6px',
                                background: 'white',
                                color: '#0078d4',
                                fontSize: '14px',
                                fontWeight: '500',
                                cursor: 'pointer',
                                transition: 'all 0.2s ease'
                            }
                        }, 'Yesterday'),
                        React.createElement('button', {
                            key: 'min-date',
                            onClick: () => {
                                pickedFromDate = minDate;
                                pickedToDate = minDate;
                                fromText = format(minDate, "MM/dd/yyyy");
                                toText = format(minDate, "MM/dd/yyyy");
                                host.setResult({ fromDate: pickedFromDate, toDate: pickedToDate });
                                reRender();
                            },
                            style: {
                                flex: 1,
                                padding: '8px 16px',
                                border: '1px solid #0078d4',
                                borderRadius: '6px',
                                background: 'white',
                                color: '#0078d4',
                                fontSize: '14px',
                                fontWeight: '500',
                                cursor: 'pointer',
                                transition: 'all 0.2s ease'
                            }
                        }, 'Min Date'),
                        React.createElement('button', {
                            key: 'max-date',
                            onClick: () => {
                                pickedFromDate = maxDate;
                                pickedToDate = maxDate;
                                fromText = format(maxDate, "MM/dd/yyyy");
                                toText = format(maxDate, "MM/dd/yyyy");
                                host.setResult({ fromDate: pickedFromDate, toDate: pickedToDate });
                                reRender();
                            },
                            style: {
                                flex: 1,
                                padding: '8px 16px',
                                border: '1px solid #0078d4',
                                borderRadius: '6px',
                                background: 'white',
                                color: '#0078d4',
                                fontSize: '14px',
                                fontWeight: '500',
                                cursor: 'pointer',
                                transition: 'all 0.2s ease'
                            }
                        }, 'Max Date')
                    ]),
                    
                    // Calendar
                    React.createElement('div', {
                        key: 'calendar',
                        style: { 
                            display: 'flex', 
                            justifyContent: 'center',
                            marginTop: '20px'
                        }
                    }, React.createElement(Calendar, {
                        mode: "range",
                        defaultMonth: pickedFromDate || startFromDate,
                        selected: { from: pickedFromDate, to: pickedToDate },
                        onSelect: handleCalendarSelect,
                        numberOfMonths: 2,
                        initialFocus: true
                    }))
                ]
            );
        };

        // Dialog rendering implementation
        const root = createRoot(options.element);
        root.render(createDialogContent());

        // Handle Enter key to close dialog with current selection
        document.addEventListener('keydown', e => {
            if (e.code == 'Enter' && pickedFromDate && pickedToDate) {
                host.close(DialogAction.OK, { fromDate: pickedFromDate, toDate: pickedToDate });
            }
        });
    }
}

export class DatePickerDialogResult {
    fromDate: Date;
    toDate: Date;
}

// Register the dialog
globalThis.dialogRegistry = globalThis.dialogRegistry || {};
globalThis.dialogRegistry[DatePickerDialog.id] = DatePickerDialog;
