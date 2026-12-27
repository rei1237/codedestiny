package com.codedestiny.app;

import org.junit.Test;
import static org.junit.Assert.*;

public class HomeWidgetDrawableTest {
    @Test public void eachAcceptedTalismanUsesItsOwnPackagedArtwork() throws ReflectiveOperationException {
        for (String id : HomeWidgetPolicy.TALISMANS) {
            String resourceName = "widget_talisman_" + id.replace('-', '_');
            int expected = R.drawable.class.getField(resourceName).getInt(null);
            assertEquals(id, expected, HomeWidgetProvider.talismanDrawable(id));
        }
        assertEquals(0, HomeWidgetProvider.talismanDrawable("wish-unknown-wealth"));
    }
}
