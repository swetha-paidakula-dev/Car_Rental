const express = require("express");
const initializeDB = require("./database");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const app = express();
app.use(express.json());

let db;

const initializeDBAndServer = async () => {
  try {
    db = await initializeDB();

    app.listen(3000, () => {
      console.log("Server Running at http://localhost:3000/");
    });
  } catch (error) {
    console.error("Error starting server:", error);
  }
};

initializeDBAndServer();

/* USER REGISTER */
app.post("/register/user", async (request, response) => {
  const { name, email, password } = request.body;   
  
  const selectedUserQuery = `
    SELECT * FROM client WHERE name='${name}';
  `;
  const databaseUser = await db.get(selectedUserQuery);

  if (databaseUser === undefined) {
    const hashedPassword = await bcrypt.hash(password, 10);

    const createdUserQuery = `
      INSERT INTO client(name,email,password,role)
      VALUES('${name}','${email}','${hashedPassword}','user');
    `;

    await db.run(createdUserQuery);
    response.send("User Registered Successfully");
  } else {
    response.status(400);
    response.send("User already Registered");
  }
});

/* Seller Register */
app.post('/register/seller', async (request, response) => {
  const { name, email, password } = request.body

  const selectedUserQuery = `SELECT * FROM client WHERE name = '${name}';`
  const databaseUser = await db.get(selectedUserQuery)

  if (databaseUser === undefined) {
    const hashedPassword = await bcrypt.hash(password, 10);

    const createdUserQuery = `
      INSERT INTO client(name,email,password,role)
      VALUES('${name}','${email}','${hashedPassword}',"seller");
    `

    await db.run(createdUserQuery)
    response.send('Seller Registered Successfully')
  } else {
    response.status(400)
    response.send("Seller already Registered")
  }
})

/* Admin Register */
app.post('/register/admin', async (request, response) => {
  const { name, email, password } = request.body

  const selectedUserQuery = `SELECT * FROM client WHERE name = '${name}';`
  const databaseUser = await db.get(selectedUserQuery)

  if (databaseUser === undefined) {
    const hashedPassword = await bcrypt.hash(password, 10);

    const createdUserQuery = `
      INSERT INTO client(name,email,password,role)
      VALUES('${name}','${email}','${hashedPassword}',"admin");
    `

    await db.run(createdUserQuery)
    response.send('Admin Registered Successfully')
  } else {
    response.status(400)
    response.send("Admin already Registered")
  }
})

/* LOGIN */
app.post("/login", async (request, response) => {
  const { name, password } = request.body;

  const getUserQuery = `
    SELECT * FROM client WHERE name='${name}';
  `;

  const databaseUser = await db.get(getUserQuery);

  if (databaseUser === undefined) {
    response.status(400);
    response.send("Invalid User");
  } else {
    const isPasswordMatched = await bcrypt.compare(
      password,
      databaseUser.password
    );

    if (isPasswordMatched) {
      const payload = {
        id: databaseUser.id,
        name: databaseUser.name,
        role: databaseUser.role,
      };

      const jwtToken = jwt.sign(payload, "MY_SECRET_TOKEN");

      response.send({
        message: "Login Successfully",
        jwtToken,
      });
    } else {
      response.status(400);
      response.send("Invalid Password");
    }
  }
});

app.post('/listofcars', async (request, response) => {
  const { start_date, end_date } = request.body;

  const availableListOfCars = `
    SELECT *
    FROM vehicle
    JOIN order_history
      ON vehicle.id = order_history.vehicle_id
    WHERE order_history.start_date <= '${end_date}'
      AND order_history.end_date >= '${start_date}'
      AND status == 'Available';
  `;

  const cars = await db.all(availableListOfCars);
  response.send(cars);
});


app.post('/vehiclebooking', async (request, response) => {
  const { user_id, vehicle_id, start_date, end_date } = request.body

  const getVehicleBooking = `
    SELECT * FROM vehicle WHERE id = '${vehicle_id}';
  `

  const vehiclebooking = await db.get(getVehicleBooking)

  if (vehiclebooking === undefined) {
    response.status(400)
    response.send("Vehicle not found")
  } else if (vehiclebooking.status !== "Available") {
    response.status(400)
    response.send("Vehicle UnAvailable")
  } else {
    const status = "Booked"

    const createBooking = `
      INSERT INTO order_history(
        user_id,
        vehicle_id,
        start_date,
        end_date,
        status,
        rate
      )
      VALUES(
        '${user_id}',
        '${vehicle_id}',
        '${start_date}',
        '${end_date}',
        '${status}',
        '${vehiclebooking.rate}'
      );
    `

    await db.run(createBooking)

  const updateVehicleStatus = `
  UPDATE vehicle
  SET status = 'Booked'
  WHERE id = '${vehicle_id}';
`;

await db.run(updateVehicleStatus);

response.send("Vehicle Booked Successfully");

  }
})

app.post('/bookingcars', async(request,response) => {
  const {user_id} = request.body 

  const bookingcars = `SELECT * FROM order_history 
  WHERE user_id = '${user_id}';`

  const bookings = await db.all(bookingcars);
  response.send(bookings)
})

// SELLER CODE 
app.post('/addvehicle', async (request,response)=>{
  const {name,model,rate,status} = request.body

  const addvehicle = `
    INSERT INTO vehicle(name,model,rate,status)
    VALUES('${name}','${model}','${rate}','${status}');
  `
  await db.run(addvehicle)
  response.send("Vehicle Added successfully")
})

app.put('/updatevehicle/:id', async (request, response) => {
  const { id } = request.params;
  const { name, model, rate, status } = request.body;

  const query = `
    UPDATE vehicle
    SET name='${name}',
        model='${model}',
        rate='${rate}',
        status='${status}'
    WHERE id='${id}';
  `;

  await db.run(query);
  response.send("Vehicle updated successfully");
});


app.delete('/vehicle/:id', async (request, response) => {
    const { id } = request.params;

    const query = `
        DELETE FROM vehicle
        WHERE id = '${id}';
    `;

    await db.run(query);

    response.send("Vehicle deleted successfully");
});

app.put('/bookingstatusupdate/:id', async (request, response) => {
  const { id } = request.params;

  const bookingQuery = `
    SELECT * FROM order_history
    WHERE id='${id}';
  `;

  const booking = await db.get(bookingQuery);

  const updateVehicleQuery = `
    UPDATE vehicle
    SET status='Available'
    WHERE id='${booking.vehicle_id}';
  `;

  await db.run(updateVehicleQuery);

  response.send("Booking completed and vehicle is available");
});

app.post('/bookingcars', async (request, response) => {
  const { start_date, end_date } = request.body;

  const query = `
    SELECT
      * FROM vehicle,
      order_history.start_date,
      order_history.end_date,
      order_history.user_id
    FROM vehicle
    JOIN order_history
      ON vehicle.id = order_history.vehicle_id
    WHERE order_history.start_date <= '${end_date}'
      AND order_history.end_date >= '${start_date}';
  `;

  const bookedCars = await db.all(query);
  response.send(bookedCars);
});



/* VEHICLE BOOKING */
app.post('/vehiclebooking', async (request, response) => {
  const { user_id, vehicle_id, start_date, end_date } = request.body

  const getVehicleBooking = `
    SELECT * FROM vehicle WHERE id = '${vehicle_id}';
  `

  const vehiclebooking = await db.get(getVehicleBooking)

  if (vehiclebooking === undefined) {
    response.status(400)
    response.send("Vehicle not found")
  } else if (vehiclebooking.status !== "Available") {
    response.status(400)
    response.send("Vehicle UnAvailable")
  } else {
    const status = "Booked"

    const createBooking = `
      INSERT INTO order_history(
        user_id,
        vehicle_id,
        start_date,
        end_date,
        status,
        rate
      )
      VALUES(
        '${user_id}',
        '${vehicle_id}',
        '${start_date}',
        '${end_date}',
        '${status}',
        '${vehiclebooking.rate}'
      );
    `

    await db.run(createBooking)

    response.send("Vehicle Booked Successfully")
  }
})
app.post('/booking', async(request,response) => {
  const {user_id,vehicle_id,start_date,end_date,status,rate} = request.body
  const createBooking = `
      INSERT INTO order_history(
        user_id,
        vehicle_id,
        start_date,
        end_date,
        status,
        rate
      )
      VALUES(
        '${user_id}',
        '${vehicle_id}',
        '${start_date}',
        '${end_date}',
        '${status}',
        '${rate}'
      );
    `

    await db.run(createBooking)

    response.send("Vehicle Booked Successfully")
})

/* UPDATE VEHICLE */
app.post('/updatevehicle', async (request, response) => {
  const { vehicle_id } = request.body

  const updateVehicle = `
    UPDATE vehicle 
    SET status = "Booked" 
    WHERE id = '${vehicle_id}';
  `

  await db.run(updateVehicle)
  response.send("Vehicle booked the User")
})

/* UPDATE BOOKING STATUS */
app.put('/bookingstatus/:id', async (request, response) => {
  const { id } = request.params
  const { status } = request.body

  const updateBookingStatus = `
    UPDATE order_history 
    SET status = '${status}'
    WHERE id = '${id}';
  `

  await db.run(updateBookingStatus)
  response.send("Booking status of car updated")
})

/* COMPLETE BOOKING */
app.put('/bookingstatusupdate/:id', async (request, response) => {
  const { id } = request.params

  const bookingCar = `
    SELECT * FROM order_history
    WHERE id='${id}';
  `

  const statusOfCar = await db.get(bookingCar)

  await db.run(`
    UPDATE order_history
    SET status='Completed'
    WHERE id='${id}';
  `)

  await db.run(`
    UPDATE vehicle
    SET status='Available'
    WHERE id='${statusOfCar.vehicle_id}';
  `)

  response.send("Booking Completed")
})

/* VEHICLE CHECK */
app.post('/bookvehiclecheck', async (request, response) => {
  const { vehicle_id, start_date, end_date } = request.body

  const checkCarStatus = `
    SELECT * FROM order_history 
    WHERE vehicle_id = '${vehicle_id}'
    AND (
      '${start_date}' <= end_date 
      AND 
      '${end_date}' >= start_date
    );
  `

  const bookingstatus = await db.get(checkCarStatus)

  if (bookingstatus !== undefined) {
    response.status(400)
    response.send("Vehicle Booked")
  } else {
    response.send("Vehicle Available")
  }
})

app.get('/checkorderhistory/:vehicle_id', async(request,response) => {
  const {vehicle_id} = request.params 
  const checkorderhistory = `
  SELECT * FROM order_history 
  WHERE vehicle_id = '${vehicle_id}';`
  const getorderhistory = await db.all(checkorderhistory);
  response.send(getorderhistory)
})
// get vehicles
app.get('/vehicles', async (request, response) => {
  const getVehiclesQuery = `
    SELECT * FROM vehicle;
  `;

  const vehicles = await db.all(getVehiclesQuery);

  response.send(vehicles);
});

// add vehicles
app.post('/vehicle', async (request,response)=>{
  const {id,name,model,rate,status} = request.body

  const addvehicle = `
    INSERT INTO vehicle(id,name,model,rate,status)
    VALUES('${id}','${name}','${model}','${rate}','${status}');
  `
  await db.run(addvehicle)
  response.send("Vehicle Added successfully")
})

app.delete('/vehicle/:id', async (request, response) => {
    const { id } = request.params;

    const query = `
        DELETE FROM vehicle
        WHERE id = '${id}';
    `;

    await db.run(query);

    response.send("Vehicle deleted successfully");
});

app.get("/checkvehicle", async (request, response) => {
  const data = await db.all("PRAGMA table_info(vehicle)");
  response.send(data);
});
module.exports = app