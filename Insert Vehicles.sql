INSERT INTO `vehicle` (`DeviceID`, `Vehicle Name`, `VIN`, `Group Name`, `Local Date`, `Local Date-Time`, `Event Name`, `Speed (Mph)`, `Odometer (Mi)`) VALUES 
('81T17116021614', '4218', '3HSDZAQR2JN216322', 'RWC Idealease - Bogota', current_date(), current_timestamp(), '(1) Engine Off', '0', '133423.31');
INSERT INTO `vehicle` (`DeviceID`, `Vehicle Name`, `VIN`, `Group Name`, `Local Date`, `Local Date-Time`, `Event Name`, `Speed (Mph)`, `Odometer (Mi)`) VALUES 
('81T17116021488', '1488', '3HSDZAQR2JN21986', 'RWC Idealease - Bogota', current_date(), current_timestamp(), '(1) Engine Off', '0', '133423.31');


UPDATE `vehicle` SET `Odometer (Mi)`= 5000 WHERE `VIN` = "3AKJGBDV0KSLG4317"
