var express = require('express');
var path = require("path");
var socket = require('socket.io');
var mysql = require('mysql');
//cookieParser = require('cookie-parser'),
var session = require('express-session'); // This module now directly reads and writes cookies on req/res

//App setup
var app = express();

var server = require("http").createServer(app);  //.Server(app)

var io = socket(server);

var loggedUsersNames = [];
var loggedUsersConn = [];

var sessions = [];
var port = 8000;

server.listen(port || 8000, function() {   //Initially placed at the end,
  console.log("Listening to Port No. " + port);
});  
  
var sessionMiddleware = session({
  secret: "kitty",
  saveUninitialized: true,//added
  resave: true//added
  //cookie: {maxAge: 80000}
});

io.use(function (socket, next) {
	//socket.request.originalUrl = socket.request.url;//added
	sessionMiddleware(socket.request, socket.request.res, next);
});
app.use(sessionMiddleware);

//app.use(cookieParser());

const config = {
  "host": "localhost",
  "user": "root",
  "password": "",
  "base": "test"
};

var db = mysql.createConnection({
  host: config.host,
  user: config.user,
  password: config.password,
  database: config.base,
  multipleStatements: true, //For multiple queries in same db.query
  dateStrings: true //For making timestamps a normal date
});

db.connect(function (error) {
  if (!!error)
	throw error;
  console.log('Mysql connected to ' + config.host + ", user " + config.user + ", database " + config.base);
});

app.use(express.static(path.join(__dirname, "public")));

io.on("connection", function(socket) { //io.on
	/*To store or access session data, simply use the request property: req.session, which is (generally) serialized as JSON */
	var req = socket.request;
	
	//socket.emit sends info to this connected user
	//io.sockets.emit send info to all connected users	
	
	//disconnect
	/*socket.on("disconnect", function() { //When back browser button, refresh or closing tab are executed 
		//callback(true);
		if (req.session.userID != null) { //Open session
		
		
			
			db.query("SELECT * FROM user WHERE id=?", [req.session.userID], function(err, rows, fields) {
				if(!!err)
					throw err;
				updateLoggedUserNames();
				//var socket = loggedUsersConn[0];
				//socket.emit('ss', {user: rows[0].Username}); //socket is dead, cannot emit
				console.log("This won't sign out user: "+ rows[0].Username);
			return;
			});	
			//console.log("This should never be executed");	
			
		}	
		else{ //Not open session
			
			//loggedUsersNames.splice(loggedUsersNames.indexOf(req.session.userID), 1);
			//updateLoggedUserNames();
			console.log("A not logged in user is cliking on the back browser button or refreshing the page ",);
		}	
	}); */

	 /*setTimeout( function() { //Sending an object when emmiting an event after 5 seconds of connection
		socket.emit("testerEvent", {description: "A custom event after 5 secs."});
	}, 5000);	*/

		
	if(req.session.userID != null ) { //If user session is open 
		//console.log("Session work??? for "+ req.session.userID);
		db.query("SELECT * FROM user WHERE id=?", [req.session.userID], function(err, rows, fields) {
			if(!!err)
				throw err;
			updateLoggedUserNames();
			socket.emit("logged_in", {us: rows[0].Username});
			
			/*setInterval(10000, function(data)){//Get last or max odometer every 10 secs
				db.query("SELECT * FROM vehicle WHERE ")
			*/
		});	
	}
	
	socket.on("login_register", function(data , callback) {
		callback(true);  
		const user = data.user,
		pass = data.pass;
		//console.log('Welcome ' + user);	
	  
		db.query("SELECT * FROM user WHERE Username=?", [user], function(err, rows, fields){ //Creates user regardless
			if(rows.length == 0){ //No rows with that Username
				//console.log("No rows with username");
				db.query("INSERT INTO user (`Username`, `Password`) VALUES(?, ?)", [user, pass], function(err, result){
					if(!!err)
						throw err;	
					console.log("User created");
					socket.emit("new_entry", {us: user});
					
				});
			}
			else{ //A row contains the Username
				
				const dataUser = rows[0].Username,
				dataPass = rows[0].Password;
				if( (dataPass == null) || (dataPass === "") || (dataUser == null) || (dataUser === "")) {
					console.log("Empty");
					socket.emit("Invalid"); 
				}
				else if(user === dataUser && pass !== dataPass){
						console.log("User already exists");
						socket.emit("username_exists", {username: user});
						
				}
				else if(user === dataUser && pass === dataPass){
						console.log("User exists");
						
						req.session.userID = rows[0].id;
						req.session.save();
						socket.emit("logged_in", {us: user}); //socket.emit
						
						//sessions.push(req.session); //saving an array with sessions, not used now
						
						loggedUsersConn.push(socket); //Saving connection of logged user 
						
						loggedUsersNames.push(user);
						
						console.log("Logged users array", loggedUsersNames);
						
						updateLoggedUserNames();
						
						console.log("His session is: " + req.session.userID);
				}
				
				else{
					socket.emit("Invalid");//console.log("User doesn't exist");

				}	
			}
		});
	});
	
	function updateLoggedUserNames() {
		io.sockets.emit("get-loggedUsers", loggedUsersNames);
	}

	socket.on("message-from-client", function(msg) {
		if (req.session.userID != null){
			db.query("SELECT * FROM user WHERE id=?", [req.session.userID], function(err, rows, fields) {
				if(!!err)
					throw err;
				io.sockets.emit("new-message", {
					message: msg.message,
					user: rows[0].Username
				});
			});
		}	
	});		

	
	socket.on("logout", function(){
		if (req.session.userID != null){
			db.query("SELECT * FROM user WHERE id=?", [req.session.userID], function(err, rows, fields) {
				if(!!err)
					throw err;
			req.session.userID = null;
			req.session.destroy();
			console.log("User: "+rows[0].Username+ " left.");
			loggedUsersNames.splice(loggedUsersNames.indexOf(rows[0].Username), 1);
			updateLoggedUserNames();
			});

			socket.emit("loggedout");
			console.log("Logged users array", loggedUsersNames);
		
		}
	});	

	socket.on("requestVehicleList", function(){
		if (req.session.userID != null){
			db.query("SELECT * FROM vehicle", function(err, rows, fields) {
				if(!!err)
					throw err;
			socket.emit("vehicleTable", {rows: rows, fields: fields});
			//console.log("Vehicle table sent");
			});
		}	
	});	
	//SELECT COUNT(*) FROM vehicle WHERE `VIN` IN ('3AKJGBDV0KSLG4317') 'SELECT uid FROM ?? where Gender IN (?)';
	socket.on("vin_exists", function(data){
		
		if (req.session.userID != null){
			db.query("SELECT * FROM vehicle WHERE VIN IN (?) ", [data.vinVal], function(err, rows, fields) {
				if(!!err)
					throw err;
				var res;
				if(rows.length == 0)
					res = 0;
				else
					res = 1;
				socket.emit("isVin", {exists: res, vinVal: data.vinVal});
			});
		}	
	});	

	socket.on("VINReport", function(data){//Populate defRep table and ALERT!!!
	
		if (req.session.userID != null){
			db.query("SELECT * FROM user WHERE id=?", [req.session.userID], function(err, row, fields) {
				if(!!err)
					throw err;
				db.query("INSERT INTO defirep (`VIN`,`submittedBy`,`des`)VALUES (?,?,?)", [data.vinVal, row[0].Username, data.comments], function(err, rows, fields) {
					if(!!err)
						throw err;
					console.log("Deficiency report submitted. VIN: "+data.vinVal);
					io.sockets.emit("defReportSubmitted", {row: row, vin: data.vinVal, comments: data.comments});//Alert here
				});
			});	

				
		}	
	});	

	socket.on("vehicleSummaryRequest", function(data){
		console.log("Button requesting information of: "+data.vin);
		if(req.session.userID != null){
			var query = "SELECT * FROM vehicle WHERE VIN = ?";
			db.query(query, [data.vin], function(err, rows, fields){ //Populate vehicle summary square
				if(!!err)
					throw err;
				socket.emit("populateSquare", {vin: data.vin, vName: rows[0]["Vehicle Name"], vGroup: rows[0]["Group Name"]});
			});

			db.query("SELECT * FROM defirep WHERE VIN = ?",[data.vin], function(err, rows, fields){ //Retrieving required info from deficiency report table 
				if(!!err)
					throw err;
				/*for(let i=0;i<rows.length; i++){
					console.log(rows[i].timestamp + " "+ rows[i].compsleted); 
				}*/
				socket.emit("populateDefReports", {rows: rows});
			});

			db.query("SELECT * FROM vehicle WHERE VIN=?", [data.vin], function(err, row, fields) {
				if(!!err)
					throw err;
				db.query("SELECT * FROM pmtask WHERE VIN = ?",[data.vin], function(err, rows, fields){ //Retrieving required pmtask table + last Odometer
					if(!!err)
						throw err;
					socket.emit("populatePMTask", {rows: rows, lastOdometer: row[0]["Odometer (Mi)"]});
				});	
			});	
		}
		//console.log(user +" "+ submitted + " " +status);
		//console.log("Vehicle name is: "+ vechicleName+" and group: ");
	});

	socket.on("deficiencyReportRequest", function(data){
		db.query("SELECT * FROM defirep WHERE faultid = ?", [data.id], function(err, rows, fields){
			//console.log("faultid is: " +data.id);
			if(!!err)
				throw err;
			socket.emit("customerDescription", { row: rows});//{ description: rows[0].des, id: rows[0].faultid, vin: rows[0].VIN}
		});
	});

	socket.on("finalDefReport", function(data){//Update in table anyway, but only alert if done
		//connection.query('UPDATE users SET Name = ? WHERE UserID = ?', [name, userId])
		db.query("UPDATE defirep SET completed = ?, comments = ? WHERE faultid = ?", [data.done, data.techNotes, data.id]);
			//console.log("Damn" + rows[0].completed);	
		//console.log("Darn " + data.done +"  " +data.id);
		socket.emit("refreshVehicleSummaryRequest", {vin: data.vin});//Refreshes VehicleSummaryRequest on the page
		if(data.done == 1){
			console.log("Deficiency report completed for " + data.vin);
			db.query("SELECT * FROM user WHERE id=?", [req.session.userID], function(err, row, fields) {
				if(!!err)
					throw err;
				io.sockets.emit("defReportCompleted", {vin: data.vin, techNotes: data.techNotes, row: row});//Alert 
			});
		}
	});

	socket.on("updateStatusinpmtaskDB", function(data){
		db.query("UPDATE pmtask SET Status = ? WHERE taskID = ?", [data.status, data.taskID]);
			//console.log("Damn" + rows[0].completed);	
		//console.log("Darn " + data.done +"  " +data.id);
		socket.emit("refreshVehicleSummaryRequest", {vin: data.vin});//Refreshes VehicleSummaryRequest on the page

	});


	socket.on("insertPMTask", function(data){ 
		if(data.lastService == 0){ //User chose current odometer
			db.query("SELECT * FROM vehicle WHERE VIN=?", [data.vin], function(err, row, fields) {
				if(!!err)
					throw err;
				db.query("INSERT INTO pmtask (`taskName`,`taskMetric`,`VIN`,`lastService`,`intervalTask`, `emailList`) VALUES (?,?,?,?,?,?)", [data.taskName, data.taskMetric, data.vin, row[0]["Odometer (Mi)"], data.interval, data.recipients], function(err, rows, fields) { 
					if(!!err)
						throw err;
					socket.emit("refreshVehicleSummaryRequest", {vin: data.vin});
					console.log("PM Task inserted into database. VIN: "+data.vin);
				});	
			});	
		}
		else {
			db.query("INSERT INTO pmtask (`taskName`,`taskMetric`,`VIN`,`lastService`,`intervalTask`, `emailList`) VALUES (?,?,?,?,?,?)", [data.taskName, data.taskMetric, data.vin, data.lastService, data.interval, data.recipients], function(err, rows, fields) {
				if(!!err)
					throw err;
				socket.emit("refreshVehicleSummaryRequest", {vin: data.vin});
				console.log("PM Task inserted into database. VIN: "+data.vin);
				//io.sockets.emit("dReportSub", {VIN: data.vinVal});//Alert here
			});
		}	
	});

	socket.on("editPMTask", function(data){
		//console.log("aca1");
		db.query("SELECT * FROM pmtask WHERE taskID=?", [data.id], function(err, row, fields) {
			if(!!err)
				throw err;
			socket.emit("editPMTaskInfo", {row:row});
			
		});
	});
	socket.on("PMTaskUpdate", function(data){
		db.query("UPDATE pmtask SET intervalTask = ?, emailList = ? WHERE taskID = ?", [data.newInterval, data.recipients, data.taskID]);
	
		socket.emit("refreshVehicleSummaryRequest", {vin: data.vin});
	});   




});

