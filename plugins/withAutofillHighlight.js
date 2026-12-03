const { withAndroidStyles } = require('expo/config-plugins');

/**
 * Android draws its own "autofilled" highlight (a light box, ignoring the app's theme) over any
 * text input that Google Password Manager just filled in. This sets that highlight to transparent
 * in the app's theme so our own dark-mode TextInput styling shows through instead.
 *
 * Native change — only takes effect in a development/production build, not in Expo Go.
 */
function withAutofillHighlight(config) {
  return withAndroidStyles(config, (config) => {
    const styles = config.modResults;
    const appTheme = styles.resources.style?.find((s) => s.$.name === 'AppTheme');

    if (appTheme) {
      const already = appTheme.item?.some((i) => i.$.name === 'android:autofilledHighlight');
      if (!already) {
        appTheme.item = appTheme.item || [];
        appTheme.item.push({
          $: { name: 'android:autofilledHighlight' },
          _: '@android:color/transparent',
        });
      }
    }

    return config;
  });
}

module.exports = withAutofillHighlight;
