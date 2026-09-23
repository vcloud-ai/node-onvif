/* ------------------------------------------------------------------
* node-onvif - service-replay.js
*
* ONVIF Profile G - Replay service (trp)
* ---------------------------------------------------------------- */
'use strict';
const mUrl    = require('url');
const mOnvifSoap = require('./soap.js');

/* ------------------------------------------------------------------
* Constructor: OnvifServiceReplay(params)
* - params:
*    - xaddr   : URL of the entry point for the replay service (Required)
*    - user    : User name (Optional)
*    - pass    : Password (Optional)
*    - time_diff: ms
* ---------------------------------------------------------------- */
function OnvifServiceReplay(params) {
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
		'xmlns:trp="http://www.onvif.org/ver10/replay/wsdl"',
		'xmlns:tt="http://www.onvif.org/ver10/schema"'
	];
}

OnvifServiceReplay.prototype._createRequestSoap = function(body) {
	let soap = mOnvifSoap.createRequestSoap({
		'body': body,
		'xmlns': this.name_space_attr_list,
		'diff': this.time_diff,
		'user': this.user,
		'pass': this.pass
	});
	return soap;
};

OnvifServiceReplay.prototype.getRequestParams = function() {
	return Object.assign({}, this.oxaddr, { port: this.port, protocol: this.protocol });
};

/* ------------------------------------------------------------------
* Method: setAuth(user, pass)
* ---------------------------------------------------------------- */
OnvifServiceReplay.prototype.setAuth = function(user, pass) {
	this.user = user || '';
	this.pass = pass || '';
	if(this.user) {
		this.oxaddr.auth = this.user + ':' + this.pass;
	} else {
		this.oxaddr.auth = '';
	}
};

/* ------------------------------------------------------------------
* Method: getReplayUri(params[, callback])
* - params:
*    - RecordingToken: string (Required)
*    - Stream        : string (Optional, default RTP-Unicast)
*    - Protocol      : string (Optional, default RTSP)
* ---------------------------------------------------------------- */
OnvifServiceReplay.prototype.getReplayUri = function(params, callback) {
	let promise = new Promise((resolve, reject) => {
		let err_msg = '';
		if(err_msg = mOnvifSoap.isInvalidValue(params, 'object')) {
			reject(new Error('The value of "params" was invalid: ' + err_msg));
			return;
		}
		if(err_msg = mOnvifSoap.isInvalidValue(params['RecordingToken'], 'string')) {
			reject(new Error('The "RecordingToken" property was invalid: ' + err_msg));
			return;
		}

		let soap_body = '';
		soap_body += '<trp:GetReplayUri>';
		soap_body +=   '<trp:StreamSetup>';
		soap_body +=     '<tt:Stream>' + (params['Stream'] || 'RTP-Unicast') + '</tt:Stream>';
		soap_body +=     '<tt:Transport>';
		soap_body +=       '<tt:Protocol>' + (params['Protocol'] || 'RTSP') + '</tt:Protocol>';
		soap_body +=     '</tt:Transport>';
		soap_body +=   '</trp:StreamSetup>';
		soap_body +=   '<trp:RecordingToken>' + mOnvifSoap.escapeXml(params['RecordingToken']) + '</trp:RecordingToken>';
		soap_body += '</trp:GetReplayUri>';

		let soap = this._createRequestSoap(soap_body);
		mOnvifSoap.requestCommand(this.getRequestParams(), 'GetReplayUri', soap).then((result) => {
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

module.exports = OnvifServiceReplay;
