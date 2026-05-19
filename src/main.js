import { createApp } from 'vue'
import config from 'devextreme/core/config'
import themes from 'devextreme/ui/themes'
import { licenseKey } from './devextreme-license.js'

// DevExtreme dark theme
import 'devextreme/dist/css/dx.dark.css'

import App from './App.vue'

config({ licenseKey })

createApp(App).mount('#app')
