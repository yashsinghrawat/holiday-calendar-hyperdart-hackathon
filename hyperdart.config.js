import pkg from './package.json' with {type:'json'}

export default  {
	// import name from package.json
	name: pkg.name,
	triggers: {
    keywords: [
        'holiday',
        'holidays',
        'public holiday',
        'public holidays'
    ]
},

query_format: {
    regex: [
        'holidays?\\s+(in|of)\\s+HD_LOCATION.*',
        'public\\s+holidays?\\s+(in|of)\\s+HD_LOCATION.*',
        'is\\s+.*\\s+(a\\s+)?holiday\\s+(in|of)\\s+HD_LOCATION.*',
        '(list|show)\\s+holidays?\\s+(in|of)\\s+HD_LOCATION.*'
    ]
},
	server: {
		location: 'dist/backend/index.js',
		configPath: 'dist/backend/wrangler.jsonc',
		schemaPath: 'dist/backend/schema.jsonc'
	},
	client: {
		// location of client side code
		// should point to pkg.umd - but currently that points to dist/index.umd.js
		location: pkg.module,
		// name of the UMD module
		moduleName: pkg.umdName || 'HD' + pkg.name,
		// baseURL is only used in local testing and ignored after publish
		// Optional: defaults to '/name' (the name of the component)
		baseURL: '/' + pkg.name,

	},
	format: {
		mainline: true,
		sidebar: true
		// "sidebar" / "mainline" / "ribbon" / "fullscreen"
	},
	permissions: {
		
	},
	info: {
		// key-values added here will be added to the compInfo section of searchData
	}
}
