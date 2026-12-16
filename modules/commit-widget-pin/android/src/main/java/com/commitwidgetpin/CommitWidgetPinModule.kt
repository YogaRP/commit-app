package com.commitwidgetpin

import android.appwidget.AppWidgetManager
import android.content.ComponentName
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class CommitWidgetPinModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("CommitWidgetPin")

    Function("isPinSupported") {
      val context = appContext.reactContext ?: return@Function false
      AppWidgetManager.getInstance(context).isRequestPinAppWidgetSupported
    }

    AsyncFunction("requestPin") { slot: Int, wide: Boolean ->
      require(slot in 1..8) { "Widget slot must be between 1 and 8." }
      val context = appContext.reactContext
        ?: throw IllegalStateException("React context is unavailable.")
      val manager = AppWidgetManager.getInstance(context)
      if (!manager.isRequestPinAppWidgetSupported) {
        false
      } else {
        val variant = if (wide) "Wide" else ""
        val provider = ComponentName(
          context.packageName,
          "${context.packageName}.StreakSlot${slot}${variant}Provider",
        )
        manager.requestPinAppWidget(provider, null, null)
      }
    }

    Function("getPlacedSlots") {
      val context = appContext.reactContext ?: return@Function emptyList<Int>()
      val manager = AppWidgetManager.getInstance(context)
      (1..8).filter { slot ->
        val standardProvider = ComponentName(
          context.packageName,
          "${context.packageName}.StreakSlot${slot}Provider",
        )
        val wideProvider = ComponentName(
          context.packageName,
          "${context.packageName}.StreakSlot${slot}WideProvider",
        )
        manager.getAppWidgetIds(standardProvider).isNotEmpty() ||
          manager.getAppWidgetIds(wideProvider).isNotEmpty()
      }
    }
  }
}
