/* ------------------------------------------------------------------
* node-onvif - service-analytics.js
*
* ONVIF Analytics service (tan), read-only: modules and rules of an
* analytics configuration. Vendors disagree on the tt:Config items, so
* creating or editing them stays with the camera UI.
* ---------------------------------------------------------------- */
'use strict';
const mUrl    = require('url');
const mOnvifSoap = require('./soap.js');

/* ------------------------------------------------------------------
* Constructor: OnvifServiceAnalytics(params)
* - params:
*    - xaddr   : URL of the entry point for the analytics service (Required)
*    - user    : User name (Optional)
*    - pass    : Password (Optional)
*    - time_diff: ms
* ---------------------------------------------------------------- */
function OnvifServiceAnalytics(params) {
	this.xaddr = '';
	this.user = '';
	this.pass = '';
	this.port = params.port;
	this.protocol = params.protocol;

	let err_msg = '';

	if(err_msg = mOnvifSoap.isInvalidValue(params, 'object')) {
		throw new Error('The value of "params" was invalid: ' + err_msg);
	}

	if('xaddr' in params) {
		if(err_msg = mOnvifSoap.isInvalidValue(params['xaddr'], 'string')) {
			throw new Error('The "xaddr" property was invalid: ' + err_msg);
		} else {
			this.xaddr = params['xaddr'];
		}
	} else {
		throw new Error('The "xaddr" property is required.');
	}

	if('user' in params) {
		if(err_msg = mOnvifSoap.isInvalidValue(params['user'], 'string', true)) {
			throw new Error('The "user" property was invalid: ' + err_msg);
		} else {
			this.user = params['user'] || '';
		}
	}

	if('pass' in params) {
		if(err_msg = mOnvifSoap.isInvalidValue(params['pass'], 'string', true)) {
			throw new Error('The "pass" property was invalid: ' + err_msg);
		} else {
			this.pass = params['pass'] || '';
		}
	}

	this.oxaddr = mUrl.parse(this.xaddr);
	if(this.user) {
		this.oxaddr.auth = this.user + ':' + this.pass;
	}

	this.time_diff = params['time_diff'];
	this.name_space_attr_list = [
		'xmlns:tan="http://www.onvif.org/ver20/analytics/wsdl"',
		'xmlns:tt="http://www.onvif.org/ver10/schema"'
	];
}

OnvifServiceAnalytics.prototype._createRequestSoap = function(body) {
	let soap = mOnvifSoap.createRequestSoap({
		'body': body,
		'xmlns': this.name_space_attr_list,
		'diff': this.time_diff,
		'user': this.user,
		'pass': this.pass
	});
	return soap;
};

OnvifServiceAnalytics.prototype.getRequestParams = function() {
	return Object.assign({}, this.oxaddr, { port: this.port, protocol: this.protocol });
};

/* ------------------------------------------------------------------
* Method: setAuth(user, pass)
* ---------------------------------------------------------------- */
OnvifServiceAnalytics.prototype.setAuth = function(user, pass) {
	this.user = user || '';
	this.pass = pass || '';
	if(this.user) {
		this.oxaddr.auth = this.user + ':' + this.pass;
	} else {
		this.oxaddr.auth = '';
	}
};

const escapeXml = (value) => String(value)
	.replace(/&/g, '&amp;')
	.replace(/</g, '&lt;')
	.replace(/>/g, '&gt;')
	.replace(/"/g, '&quot;');

OnvifServiceAnalytics.prototype._sendForConfiguration = function(method, params, callback) {
	let promise = new Promise((resolve, reject) => {
		let err_msg = '';
		if(err_msg = mOnvifSoap.isInvalidValue(params, 'object')) {
			reject(new Error('The value of "params" was invalid: ' + err_msg));
			return;
		}
		if(err_msg = mOnvifSoap.isInvalidValue(params['configurationToken'], 'string')) {
			reject(new Error('The "configurationToken" property was invalid: ' + err_msg));
			return;
		}
		let soap_body = '<tan:' + method + '>';
		soap_body += '<tan:ConfigurationToken>' + escapeXml(params['configurationToken']) + '</tan:ConfigurationToken>';
		soap_body += '</tan:' + method + '>';
		let soap = this._createRequestSoap(soap_body);
		mOnvifSoap.requestCommand(this.getRequestParams(), method, soap).then((result) => {
			resolve(result);
		}).catch((error) => {
			reject(error);
		});
	});
	if(callback) {
		promise.then((result) => {
			callback(null, result);
		}).catch((error) => {
			callback(error);
		});
	} else {
		return promise;
	}
};

/* ------------------------------------------------------------------
* Method: getSupportedAnalyticsModules(params[, callback])
* - params:
*   - configurationToken : analytics configuration token (Required)
* ---------------------------------------------------------------- */
OnvifServiceAnalytics.prototype.getSupportedAnalyticsModules = function(params, callback) {
	return this._sendForConfiguration('GetSupportedAnalyticsModules', params, callback);
};

/* ------------------------------------------------------------------
* Method: getAnalyticsModules(params[, callback])
* ---------------------------------------------------------------- */
OnvifServiceAnalytics.prototype.getAnalyticsModules = function(params, callback) {
	return this._sendForConfiguration('GetAnalyticsModules', params, callback);
};

/* ------------------------------------------------------------------
* Method: getSupportedRules(params[, callback])
* ---------------------------------------------------------------- */
OnvifServiceAnalytics.prototype.getSupportedRules = function(params, callback) {
	return this._sendForConfiguration('GetSupportedRules', params, callback);
};

/* ------------------------------------------------------------------
* Method: getRules(params[, callback])
* ---------------------------------------------------------------- */
OnvifServiceAnalytics.prototype.getRules = function(params, callback) {
	return this._sendForConfiguration('GetRules', params, callback);
};

/* ------------------------------------------------------------------
* Method: getSupportedMetadata([params, callback])
* - params:
*   - type : analytics module type to narrow the answer (Optional)
*
* Profile M: what the device can put into its metadata stream (object
* classes, sample frame, events per module type).
* ---------------------------------------------------------------- */
OnvifServiceAnalytics.prototype.getSupportedMetadata = function(params, callback) {
	if(typeof params === 'function') {
		callback = params;
		params = null;
	}
	let promise = new Promise((resolve, reject) => {
		let soap_body = '<tan:GetSupportedMetadata>';
		if(params && params['type']) {
			soap_body += '<tan:Type>' + escapeXml(params['type']) + '</tan:Type>';
		}
		soap_body += '</tan:GetSupportedMetadata>';
		let soap = this._createRequestSoap(soap_body);
		mOnvifSoap.requestCommand(this.getRequestParams(), 'GetSupportedMetadata', soap).then((result) => {
			resolve(result);
		}).catch((error) => {
			reject(error);
		});
	});
	if(callback) {
		promise.then((result) => {
			callback(null, result);
		}).catch((error) => {
			callback(error);
		});
	} else {
		return promise;
	}
};

module.exports = OnvifServiceAnalytics;
