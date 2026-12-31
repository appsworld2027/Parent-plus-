import android.accessibilityservice.AccessibilityServiceInfo;
import android.app.UiAutomation;
import android.graphics.Rect;
import android.view.accessibility.AccessibilityNodeInfo;
import java.io.PrintStream;
import java.util.concurrent.TimeoutException;

/** Says what is on the emulator's screen, in the words of `uiautomator dump`, also while the screen moves. Android's own tool wants one second without any change; while a class is recorded
 * the clock and the loudness move all the time, so it gives up, ends with 0 and leaves the file of an older screen. Built by install.sh, run with app_process; never part of the app. */
public final class Screen {
  public static void main(String[] args) throws Exception {
    // The way into the screen that Android's own tool has; it is not in the public SDK.
    Class<?> kind = Class.forName("com.android.uiautomator.core.UiAutomationShellWrapper"); Object way = kind.getDeclaredConstructor().newInstance();
    kind.getMethod("connect").invoke(way);
    try {
      UiAutomation ui = (UiAutomation) kind.getMethod("getUiAutomation").invoke(way);
      AccessibilityServiceInfo info = ui.getServiceInfo();
      info.flags |= AccessibilityServiceInfo.FLAG_REPORT_VIEW_IDS | AccessibilityServiceInfo.FLAG_INCLUDE_NOT_IMPORTANT_VIEWS | AccessibilityServiceInfo.FLAG_RETRIEVE_INTERACTIVE_WINDOWS;
      ui.setServiceInfo(info);
      try { ui.waitForIdle(500, 3000); } catch (TimeoutException moving) { /* read all the same */ }
      AccessibilityNodeInfo root = ui.getRootInActiveWindow();
      if (root == null) throw new IllegalStateException("no window");
      Rect all = new Rect(); root.getBoundsInScreen(all);
      StringBuilder out = new StringBuilder("<screen>"); say(root, all, out);
      PrintStream to = new PrintStream(System.out, true, "UTF-8"); to.println(out.append("</screen>"));
    } finally { kind.getMethod("disconnect").invoke(way); }
    System.exit(0);
  }

  private static void say(AccessibilityNodeInfo n, Rect all, StringBuilder out) {
    Rect at = new Rect(); n.getBoundsInScreen(at); if (!at.intersect(all)) at.setEmpty();
    out.append("<node resource-id=\"").append(safe(n.getViewIdResourceName())).append("\" class=\"").append(safe(n.getClassName())).append("\" text=\"").append(safe(n.getText()))
      .append("\" content-desc=\"").append(safe(n.getContentDescription())).append("\" enabled=\"").append(n.isEnabled())
      .append("\" bounds=\"[").append(at.left).append(',').append(at.top).append("][").append(at.right).append(',').append(at.bottom).append("]\"/>");
    // A moving screen may lose a child between the count and the look.
    for (int i = 0; i < n.getChildCount(); i++) { AccessibilityNodeInfo child = n.getChild(i); if (child != null && child.isVisibleToUser()) say(child, all, out); }
  }

  private static String safe(CharSequence s) {
    return s == null ? "" : s.toString().replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;").replace("\n", "&#10;");
  }
}
