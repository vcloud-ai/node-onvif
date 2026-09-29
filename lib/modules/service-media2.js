/* ------------------------------------------------------------------
* node-onvif - service-media2.js
*
* ONVIF Media2 service (tr2), the Profile M configuration surface
* ---------------------------------------------------------------- */
'use strict';
const mUrl    = require('url');
const mOnvifSoap = require('./soap.js');

const CONCRETE_SET_DIALECT = 'http://www.onvif.org/ver10/tev/topicExpression/ConcreteSet';

/* ------------------------------------------------------------------
* Constructor: OnvifServiceMedia2(params)
* - params:
*    - xaddr   : URL of the entry point for the Media2 service (Required)
*    - user    : User name (Optional)
*    - pass    : Password (Optional)
*    - time_diff: ms
* ---------------------------------------------------------------- */
function OnvifServiceMedia2(params) {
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
		'xmlns:tr2="http://www.onvif.org/ver20/media/wsdl"',
		'xmlns:tt="http://www.onvif.org/ver10/schema"',
		'xmlns:wsnt="http://docs.oasis-open.org/wsn/b-2"',
		'xmlns:tns1="http://www.onvif.org/ver10/topics"'
	];
}

OnvifServiceMedia2.prototype._createRequestSoap = function(body) {
	let soap = mOnvifSoap.createRequestSoap({
		'body': body,
		'xmlns': this.name_space_attr_list,
		'diff': this.time_diff,
		'user': this.user,
		'pass': this.pass
	});
	return soap;
};

OnvifServiceMedia2.prototype.getRequestParams = function() {
	return Object.assign({}, this.oxaddr, { port: this.port, protocol: this.protocol });
};

/* ------------------------------------------------------------------
* Method: setAuth(user, pass)
* ---------------------------------------------------------------- */
OnvifServiceMedia2.prototype.setAuth = function(user, pass) {
	this.user = user || '';
	this.pass = pass || '';
	if(this.user) {
		this.oxaddr.auth = this.user + ':' + this.pass;
	} else {
		this.oxaddr.auth = '';
	}
};

OnvifServiceMedia2.prototype._send = function(method, soap_body, callback) {
	let promise = new Promise((resolve, reject) => {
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

const escapeXml = (value) => String(value)
	.replace(/&/g, '&amp;')
	.replace(/</g, '&lt;')
	.replace(/>/g, '&gt;')
	.replace(/"/g, '&quot;');

const tokenSelector = (params) => {
	let body = '';
	if(params && params['configurationToken']) {
		body += '<tr2:ConfigurationToken>' + escapeXml(params['configurationToken']) + '</tr2:ConfigurationToken>';
	}
	if(params && params['profileToken']) {
		body += '<tr2:ProfileToken>' + escapeXml(params['profileToken']) + '</tr2:ProfileToken>';
	}
	return body;
};

/* ------------------------------------------------------------------
* Method: getProfiles([params, callback])
* - params:
*   - token : profile token (Optional)
*   - type  : 'All' or a list of configuration types (Optional)
* ---------------------------------------------------------------- */
OnvifServiceMedia2.prototype.getProfiles = function(params, callback) {
	if(typeof params === 'function') {
		callback = params;
		params = null;
	}
	let soap_body = '<tr2:GetProfiles>';
	if(params && params['token']) {
		soap_body += '<tr2:Token>' + escapeXml(params['token']) + '</tr2:Token>';
	}
	let types = params && params['type'] ? [].concat(params['type']) : [];
	types.forEach((type) => {
		soap_body += '<tr2:Type>' + escapeXml(type) + '</tr2:Type>';
	});
	soap_body += '</tr2:GetProfiles>';
	return this._send('GetProfiles', soap_body, callback);
};

/* ------------------------------------------------------------------
* Method: getMetadataConfigurations([params, callback])
* - params:
*   - configurationToken (Optional)
*   - profileToken       (Optional)
* ---------------------------------------------------------------- */
OnvifServiceMedia2.prototype.getMetadataConfigurations = function(params, callback) {
	if(typeof params === 'function') {
		callback = params;
		params = null;
	}
	let soap_body = '<tr2:GetMetadataConfigurations>' + tokenSelector(params) + '</tr2:GetMetadataConfigurations>';
	return this._send('GetMetadataConfigurations', soap_body, callback);
};

/* ------------------------------------------------------------------
* Method: getMetadataConfigurationOptions([params, callback])
* ---------------------------------------------------------------- */
OnvifServiceMedia2.prototype.getMetadataConfigurationOptions = function(params, callback) {
	if(typeof params === 'function') {
		callback = params;
		params = null;
	}
	let soap_body = '<tr2:GetMetadataConfigurationOptions>' + tokenSelector(params) + '</tr2:GetMetadataConfigurationOptions>';
	return this._send('GetMetadataConfigurationOptions', soap_body, callback);
};

/* ------------------------------------------------------------------
* Method: getAnalyticsConfigurations([params, callback])
* ---------------------------------------------------------------- */
OnvifServiceMedia2.prototype.getAnalyticsConfigurations = function(params, callback) {
	if(typeof params === 'function') {
		callback = params;
		params = null;
	}
	let soap_body = '<tr2:GetAnalyticsConfigurations>' + tokenSelector(params) + '</tr2:GetAnalyticsConfigurations>';
	return this._send('GetAnalyticsConfigurations', soap_body, callback);
};

/* ------------------------------------------------------------------
* Method: setMetadataConfiguration(params[, callback])
* - params (the whole configuration, the service replaces it):
*   - token          : configuration token (Required)
*   - name           : (Optional, defaults to the token)
*   - useCount       : (Optional, 0)
*   - analytics      : boolean, stream analytics metadata (Optional)
*   - events         : true for every event, or a topic expression string
*                      such as 'tns1:RuleEngine//.' (Optional)
*   - ptzStatus      : { status: bool, position: bool } (Optional)
*   - multicast      : { address, port, ttl, autoStart } (Optional)
*   - sessionTimeout : ISO duration (Optional, 'PT60S')
* ---------------------------------------------------------------- */
OnvifServiceMedia2.prototype.setMetadataConfiguration = function(params, callback) {
	let err_msg = '';
	if(err_msg = mOnvifSoap.isInvalidValue(params, 'object')) {
		throw new Error('The value of "params" was invalid: ' + err_msg);
	}
	if(err_msg = mOnvifSoap.isInvalidValue(params['token'], 'string')) {
		throw new Error('The "token" property was invalid: ' + err_msg);
	}

	let multicast = params['multicast'] || {};
	let address = multicast['address'] || '0.0.0.0';
	let isV6 = address.indexOf(':') !== -1;

	let soap_body = '<tr2:SetMetadataConfiguration>';
	soap_body += '<tr2:Configuration token="' + escapeXml(params['token']) + '">';
	soap_body += '<tt:Name>' + escapeXml(params['name'] || params['token']) + '</tt:Name>';
	soap_body += '<tt:UseCount>' + (Number(params['useCount']) || 0) + '</tt:UseCount>';
	if(params['ptzStatus']) {
		soap_body += '<tt:PTZStatus>';
		soap_body += '<tt:Status>' + (params['ptzStatus']['status'] ? 'true' : 'false') + '</tt:Status>';
		soap_body += '<tt:Position>' + (params['ptzStatus']['position'] ? 'true' : 'false') + '</tt:Position>';
		soap_body += '</tt:PTZStatus>';
	}
	if(params['events'] === true) {
		soap_body += '<tt:Events/>';
	} else if(typeof params['events'] === 'string' && params['events']) {
		soap_body += '<tt:Events><tt:Filter>';
		soap_body += '<wsnt:TopicExpression Dialect="' + CONCRETE_SET_DIALECT + '">' + escapeXml(params['events']) + '</wsnt:TopicExpression>';
		soap_body += '</tt:Filter></tt:Events>';
	}
	if(typeof params['analytics'] === 'boolean') {
		soap_body += '<tt:Analytics>' + (params['analytics'] ? 'true' : 'false') + '</tt:Analytics>';
	}
	soap_body += '<tt:Multicast>';
	soap_body += '<tt:Address><tt:Type>' + (isV6 ? 'IPv6' : 'IPv4') + '</tt:Type>';
	soap_body += (isV6 ? '<tt:IPv6Address>' : '<tt:IPv4Address>') + escapeXml(address) + (isV6 ? '</tt:IPv6Address>' : '</tt:IPv4Address>');
	soap_body += '</tt:Address>';
	soap_body += '<tt:Port>' + (Number(multicast['port']) || 0) + '</tt:Port>';
	soap_body += '<tt:TTL>' + (Number(multicast['ttl']) || 1) + '</tt:TTL>';
	soap_body += '<tt:AutoStart>' + (multicast['autoStart'] ? 'true' : 'false') + '</tt:AutoStart>';
	soap_body += '</tt:Multicast>';
	soap_body += '<tt:SessionTimeout>' + escapeXml(params['sessionTimeout'] || 'PT60S') + '</tt:SessionTimeout>';
	soap_body += '</tr2:Configuration>';
	soap_body += '</tr2:SetMetadataConfiguration>';
	return this._send('SetMetadataConfiguration', soap_body, callback);
};

const configurationRef = (params) => {
	let body = '<tr2:ProfileToken>' + escapeXml(params['profileToken']) + '</tr2:ProfileToken>';
	body += '<tr2:Configuration>';
	body += '<tr2:Type>' + escapeXml(params['type']) + '</tr2:Type>';
	if(params['token']) {
		body += '<tr2:Token>' + escapeXml(params['token']) + '</tr2:Token>';
	}
	body += '</tr2:Configuration>';
	return body;
};

/* ------------------------------------------------------------------
* Method: addConfiguration(params[, callback])
* - params:
*   - profileToken : (Required)
*   - type         : 'Metadata', 'Analytics', ... (Required)
*   - token        : configuration token (Required)
* ---------------------------------------------------------------- */
OnvifServiceMedia2.prototype.addConfiguration = function(params, callback) {
	let err_msg = '';
	if(err_msg = mOnvifSoap.isInvalidValue(params, 'object')) {
		throw new Error('The value of "params" was invalid: ' + err_msg);
	}
	if(err_msg = mOnvifSoap.isInvalidValue(params['profileToken'], 'string')) {
		throw new Error('The "profileToken" property was invalid: ' + err_msg);
	}
	if(err_msg = mOnvifSoap.isInvalidValue(params['type'], 'string')) {
		throw new Error('The "type" property was invalid: ' + err_msg);
	}
	let soap_body = '<tr2:AddConfiguration>' + configurationRef(params) + '</tr2:AddConfiguration>';
	return this._send('AddConfiguration', soap_body, callback);
};

/* ------------------------------------------------------------------
* Method: removeConfiguration(params[, callback])
* - params: as addConfiguration; without token every configuration of
*   that type leaves the profile
* ---------------------------------------------------------------- */
OnvifServiceMedia2.prototype.removeConfiguration = function(params, callback) {
	let err_msg = '';
	if(err_msg = mOnvifSoap.isInvalidValue(params, 'object')) {
		throw new Error('The value of "params" was invalid: ' + err_msg);
	}
	if(err_msg = mOnvifSoap.isInvalidValue(params['profileToken'], 'string')) {
		throw new Error('The "profileToken" property was invalid: ' + err_msg);
	}
	if(err_msg = mOnvifSoap.isInvalidValue(params['type'], 'string')) {
		throw new Error('The "type" property was invalid: ' + err_msg);
	}
	let soap_body = '<tr2:RemoveConfiguration>' + configurationRef(params) + '</tr2:RemoveConfiguration>';
	return this._send('RemoveConfiguration', soap_body, callback);
};

/* ------------------------------------------------------------------
* Method: getStreamUri(params[, callback])
* - params:
*   - profileToken : (Required)
*   - protocol     : 'RtspUnicast' (default), 'RtspMulticast', 'RTSP', ...
* ---------------------------------------------------------------- */
OnvifServiceMedia2.prototype.getStreamUri = function(params, callback) {
	let err_msg = '';
	if(err_msg = mOnvifSoap.isInvalidValue(params, 'object')) {
		throw new Error('The value of "params" was invalid: ' + err_msg);
	}
	if(err_msg = mOnvifSoap.isInvalidValue(params['profileToken'], 'string')) {
		throw new Error('The "profileToken" property was invalid: ' + err_msg);
	}
	let soap_body = '<tr2:GetStreamUri>';
	soap_body += '<tr2:Protocol>' + escapeXml(params['protocol'] || 'RtspUnicast') + '</tr2:Protocol>';
	soap_body += '<tr2:ProfileToken>' + escapeXml(params['profileToken']) + '</tr2:ProfileToken>';
	soap_body += '</tr2:GetStreamUri>';
	return this._send('GetStreamUri', soap_body, callback);
};

module.exports = OnvifServiceMedia2;
