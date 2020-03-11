<?php
  // header('Access-Control-Allow-Origin: *');

   $to = $_GET['to'];
   $subject = $_GET['subject'];
   $message = $_GET['message'];
   $from = 'lfquinterog@gmail.com';
   
	// Sending email
	if(mail($to, $subject, $message)){
		$output = 'Your mail has been sent successfully.';
	} else{
		$output =  'Unable to send email. Please try again.';
	}

echo json_encode($output);

?>