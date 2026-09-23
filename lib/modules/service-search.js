/* ------------------------------------------------------------------
* node-onvif - service-search.js
*
* ONVIF Profile G - RecordingSearch service (tse)
* ---------------------------------------------------------------- */
'use strict';
const mUrl    = require('url');
const mOnvifSoap = require('./soap.js');

/* ------------------------------------------------------------------
* Constructor: OnvifServiceSearch(params)
* - params:
*    - xaddr   : URL of the entry point for the search service (Required)
*    - user    : User name (Optional)
*    - pass    : Password (Optional)
*    - time_diff: ms
* ---------------------------------------------------------------- */
function OnvifServiceSearch(params) {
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
		'xmlns:tse="http://www.onvif.org/ver10/search/wsdl"',
		'xmlns:tt="http://www.onvif.org/ver10/schema"'
	];
}

OnvifServiceSearch.prototype._createRequestSoap = function(body) {
	let soap = mOnvifSoap.createRequestSoap({
		'body': body,
		'xmlns': this.name_space_attr_list,
		'diff': this.time_diff,
		'user': this.user,
		'pass': this.pass
	});
	return soap;
};

OnvifServiceSearch.prototype.getRequestParams = function() {
	return Object.assign({}, this.oxaddr, { port: this.port, protocol: this.protocol });
};

/* ------------------------------------------------------------------
* Method: setAuth(user, pass)
* ---------------------------------------------------------------- */
OnvifServiceSearch.prototype.setAuth = function(user, pass) {
	this.user = user || '';
	this.pass = pass || '';
	if(this.user) {
		this.oxaddr.auth = this.user + ':' + this.pass;
	} else {
		this.oxaddr.auth = '';
	}
};

/* ------------------------------------------------------------------
* Method: getRecordingSummary([callback])
*
* The span of recorded data on the device: DataFrom, DataUntil,
* NumberRecordings. Note this operation belongs to the search wsdl.
* ---------------------------------------------------------------- */
OnvifServiceSearch.prototype.getRecordingSummary = function(callback) {
	let promise = new Promise((resolve, reject) => {
		let soap_body = '<tse:GetRecordingSummary/>';
		let soap = this._createRequestSoap(soap_body);
		mOnvifSoap.requestCommand(this.getRequestParams(), 'GetRecordingSummary', soap).then((result) => {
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
* Method: findEvents(params[, callback])
* - params:
*    - StartPoint       : xs:dateTime string (Required)
*    - EndPoint         : xs:dateTime string (Optional)
*    - RecordingToken   : string (Optional) - limits the scope to one recording
*    - IncludeStartState: boolean (Optional, default true)
*    - MaxMatches       : integer (Optional)
*    - KeepAliveTime    : xs:duration string (Optional, default PT60S)
* ---------------------------------------------------------------- */
OnvifServiceSearch.prototype.findEvents = function(params, callback) {
	let promise = new Promise((resolve, reject) => {
		let err_msg = '';
		if(err_msg = mOnvifSoap.isInvalidValue(params, 'object')) {
			reject(new Error('The value of "params" was invalid: ' + err_msg));
			return;
		}
		if(err_msg = mOnvifSoap.isInvalidValue(params['StartPoint'], 'string')) {
			reject(new Error('The "StartPoint" property was invalid: ' + err_msg));
			return;
		}
		if('EndPoint' in params) {
			if(err_msg = mOnvifSoap.isInvalidValue(params['EndPoint'], 'string')) {
				reject(new Error('The "EndPoint" property was invalid: ' + err_msg));
				return;
			}
		}
		if('RecordingToken' in params) {
			if(err_msg = mOnvifSoap.isInvalidValue(params['RecordingToken'], 'string')) {
				reject(new Error('The "RecordingToken" property was invalid: ' + err_msg));
				return;
			}
		}
		if('MaxMatches' in params) {
			if(err_msg = mOnvifSoap.isInvalidValue(params['MaxMatches'], 'integer')) {
				reject(new Error('The "MaxMatches" property was invalid: ' + err_msg));
				return;
			}
		}
		if('KeepAliveTime' in params) {
			if(err_msg = mOnvifSoap.isInvalidValue(params['KeepAliveTime'], 'string')) {
				reject(new Error('The "KeepAliveTime" property was invalid: ' + err_msg));
				return;
			}
		}

		const includeStartState = ('IncludeStartState' in params) ? Boolean(params['IncludeStartState']) : true;

		let soap_body = '';
		soap_body += '<tse:FindEvents>';
		soap_body +=   '<tse:StartPoint>' + mOnvifSoap.escapeXml(params['StartPoint']) + '</tse:StartPoint>';
		if('EndPoint' in params) {
			soap_body += '<tse:EndPoint>' + mOnvifSoap.escapeXml(params['EndPoint']) + '</tse:EndPoint>';
		}
		soap_body +=   '<tse:Scope>';
		if('RecordingToken' in params) {
			soap_body += '<tt:IncludedRecordings>' + mOnvifSoap.escapeXml(params['RecordingToken']) + '</tt:IncludedRecordings>';
		}
		soap_body +=   '</tse:Scope>';
		soap_body +=   '<tse:SearchFilter></tse:SearchFilter>';
		soap_body +=   '<tse:IncludeStartState>' + (includeStartState ? 'true' : 'false') + '</tse:IncludeStartState>';
		if('MaxMatches' in params) {
			soap_body += '<tse:MaxMatches>' + params['MaxMatches'] + '</tse:MaxMatches>';
		}
		soap_body +=   '<tse:KeepAliveTime>' + (params['KeepAliveTime'] || 'PT60S') + '</tse:KeepAliveTime>';
		soap_body += '</tse:FindEvents>';

		let soap = this._createRequestSoap(soap_body);
		mOnvifSoap.requestCommand(this.getRequestParams(), 'FindEvents', soap).then((result) => {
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
* Method: getEventSearchResults(params[, callback])
* - params:
*    - SearchToken: string (Required)
*    - MinResults : integer (Optional)
*    - MaxResults : integer (Optional)
*    - WaitTime   : xs:duration string (Optional)
* ---------------------------------------------------------------- */
OnvifServiceSearch.prototype.getEventSearchResults = function(params, callback) {
	let promise = new Promise((resolve, reject) => {
		let err_msg = '';
		if(err_msg = mOnvifSoap.isInvalidValue(params, 'object')) {
			reject(new Error('The value of "params" was invalid: ' + err_msg));
			return;
		}
		if(err_msg = mOnvifSoap.isInvalidValue(params['SearchToken'], 'string')) {
			reject(new Error('The "SearchToken" property was invalid: ' + err_msg));
			return;
		}
		if('MinResults' in params) {
			if(err_msg = mOnvifSoap.isInvalidValue(params['MinResults'], 'integer')) {
				reject(new Error('The "MinResults" property was invalid: ' + err_msg));
				return;
			}
		}
		if('MaxResults' in params) {
			if(err_msg = mOnvifSoap.isInvalidValue(params['MaxResults'], 'integer')) {
				reject(new Error('The "MaxResults" property was invalid: ' + err_msg));
				return;
			}
		}
		if('WaitTime' in params) {
			if(err_msg = mOnvifSoap.isInvalidValue(params['WaitTime'], 'string')) {
				reject(new Error('The "WaitTime" property was invalid: ' + err_msg));
				return;
			}
		}

		let soap_body = '';
		soap_body += '<tse:GetEventSearchResults>';
		soap_body +=   '<tse:SearchToken>' + mOnvifSoap.escapeXml(params['SearchToken']) + '</tse:SearchToken>';
		if('MinResults' in params) {
			soap_body += '<tse:MinResults>' + params['MinResults'] + '</tse:MinResults>';
		}
		if('MaxResults' in params) {
			soap_body += '<tse:MaxResults>' + params['MaxResults'] + '</tse:MaxResults>';
		}
		if('WaitTime' in params) {
			soap_body += '<tse:WaitTime>' + params['WaitTime'] + '</tse:WaitTime>';
		}
		soap_body += '</tse:GetEventSearchResults>';

		let soap = this._createRequestSoap(soap_body);
		mOnvifSoap.requestCommand(this.getRequestParams(), 'GetEventSearchResults', soap).then((result) => {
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
* Method: endSearch(params[, callback])
* - params:
*    - SearchToken: string (Required)
* ---------------------------------------------------------------- */
OnvifServiceSearch.prototype.endSearch = function(params, callback) {
	let promise = new Promise((resolve, reject) => {
		let err_msg = '';
		if(err_msg = mOnvifSoap.isInvalidValue(params, 'object')) {
			reject(new Error('The value of "params" was invalid: ' + err_msg));
			return;
		}
		if(err_msg = mOnvifSoap.isInvalidValue(params['SearchToken'], 'string')) {
			reject(new Error('The "SearchToken" property was invalid: ' + err_msg));
			return;
		}

		let soap_body = '';
		soap_body += '<tse:EndSearch>';
		soap_body +=   '<tse:SearchToken>' + mOnvifSoap.escapeXml(params['SearchToken']) + '</tse:SearchToken>';
		soap_body += '</tse:EndSearch>';

		let soap = this._createRequestSoap(soap_body);
		mOnvifSoap.requestCommand(this.getRequestParams(), 'EndSearch', soap).then((result) => {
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

module.exports = OnvifServiceSearch;
