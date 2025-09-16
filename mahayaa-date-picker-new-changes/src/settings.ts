"use strict";

import { formattingSettings } from "powerbi-visuals-utils-formattingmodel";
import { dataViewObjectsParser } from "powerbi-visuals-utils-dataviewutils";

import FormattingSettingsCard = formattingSettings.SimpleCard;
import FormattingSettingsSlice = formattingSettings.Slice;
import FormattingSettingsModel = formattingSettings.Model;

/**
 * Data Point Formatting Card (Color options)
 */
class DataPointCardSettings extends FormattingSettingsCard {
    defaultColor = new formattingSettings.ColorPicker({
        name: "defaultColor",
        displayName: "Default color",
        value: { value: "" }
    });

    showAllDataPoints = new formattingSettings.ToggleSwitch({
        name: "showAllDataPoints",
        displayName: "Show all",
        value: true
    });

    fill = new formattingSettings.ColorPicker({
        name: "fill",
        displayName: "Fill",
        value: { value: "" }
    });

    fillRule = new formattingSettings.ColorPicker({
        name: "fillRule",
        displayName: "Color saturation",
        value: { value: "" }
    });

    fontSize = new formattingSettings.NumUpDown({
        name: "fontSize",
        displayName: "Text Size",
        value: 12
    });

    name: string = "dataPoint";
    displayName: string = "Data colors";
    slices: Array<FormattingSettingsSlice> = [
        this.defaultColor,
        this.showAllDataPoints,
        this.fill,
        this.fillRule,
        this.fontSize
    ];
}

/**
 * Presets Card (Date filter presets)
 */
class PresetsCardSettings extends FormattingSettingsCard {
    // Single dropdown instead of multiple toggles
    preset = new formattingSettings.AutoDropdown({
        name: "preset",            // must match capabilities.json
        displayName: "Chart Filter",
        value: "none"              // default
    });
    selectionStyle = new formattingSettings.AutoDropdown({
        name: "Selection Style",            // must match capabilities.json
        displayName: "Selection Style",
        value: "slider"              // default
    });
    toggleOption = new formattingSettings.ToggleSwitch({
        name: "toggleOption",
        displayName: "Pop Up Mode",
        value: false
    });

    name: string = "presets";     // must match capabilities.json
    displayName: string = "Presets";
    slices: Array<FormattingSettingsSlice> = [this.preset, this.selectionStyle,this.toggleOption];
}



/**
 * Visual Formatting Settings Model (new API for formatting pane)
 */
export class VisualFormattingSettingsModel extends FormattingSettingsModel {
    dataPointCard = new DataPointCardSettings();
    presetsCard = new PresetsCardSettings();

    cards = [this.dataPointCard, this.presetsCard];
}

/**
 * Legacy parser (so you can read settings in visual.ts)
 */
// export class PresetsSettings {
//     public showThisMonth: boolean = false;
//     public showLastMonth: boolean = false;
//     public showLast7Days: boolean = false;
//     public showLast30Days: boolean = false;
// }

// export class VisualSettings extends dataViewObjectsParser.DataViewObjectsParser {
//     public presets: PresetsSettings = new PresetsSettings();
// }
