// Run from File > Scripts > Run Script File with InkWash-DynamicFX.txt alongside.
(function () {
    var file = File(File($.fileName).parent.fsName + "/InkWash-DynamicFX.txt");
    file.encoding = "UTF-8";
    if (!file.open("r")) throw Error("Cannot open " + file.fsName);
    var expression = file.read();
    file.close();
    if (!app.project || app.project.expressionEngine !== "javascript-1.0") {
        throw Error("Open a project with the JavaScript expression engine.");
    }
    var effectId = null;
    var effects = app.effects;
    for (var i = 0; i < effects.length; i++) {
        if (/^DynamicFx$/i.test(effects[i].matchName) || /^DynamicFx$/i.test(effects[i].displayName)) {
            effectId = effects[i].matchName;
            break;
        }
    }
    if (!effectId) throw Error("DynamicFx is not loaded. Check installation and restart After Effects.");

    app.beginUndoGroup("Ink Wash - DynamicFx Test");
    try {
        var comp = app.project.items.addComp("Ink Wash - DynamicFx Test", 1080, 1080, 1, 10, 30);
        var layer = comp.layers.addSolid([0,0,0], "Ink Wash", 1080, 1080, 1, 10);
        var fx = layer.property("ADBE Effect Parade").addProperty(effectId);
        var source = fx.property("Source (use expression)");
        if (!source || !source.canSetExpression) throw Error("DynamicFx Source unavailable.");
        source.expression = expression;
        if (source.expressionError) throw Error(source.expressionError);
        comp.openInViewer();
        layer.selected = true;
        fx.selected = true;
    } finally {
        app.endUndoGroup();
    }
})();
