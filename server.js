var express = require("express");
var cors = require("cors");
var app = express();
var path = require("path");
const port = process.env.PORT || 3000;

// Load environment variables from config.env file
require("dotenv").config({ path: "./config.env" });
const { MongoClient, ObjectId } = require("mongodb");
const uri = process.env.MONGODB_PREFIX + process.env.MONGODB_USERNAME + ":" +
    process.env.MONGODB_PASSWORD + process.env.MONGODB_URL;
const client = new MongoClient(uri);
const db = client.db("LessonsDB");

app.use(express.json());
app.use(cors());

// Middleware to log incoming requests
app.use(function (request, response, next) {
    console.log("In comes a request to " + request.method + " to URL " + request.url);
    next();
});

app.listen(port, function () {
    console.log("App started on port " + port);
});

// Route to get all lessons from the database
app.get("/lessons", async function (request, response) {
    let collection = await db.collection("Lessons");
    let results = await collection.find({}).toArray();
    response.send(results);
});

var publicPath = path.resolve(__dirname, "images");

app.use("/images", express.static(publicPath));

app.use("/images", function (request, response) {
    response.status(404).send("images not found");
});

// Route to handle new orders
app.post("/orders", async function (request, response) {
    var order = request.body;
    console.log("New Order received: "
        + "\nCustomer: " + order.name
        + "\nPhoneNo: " + order.phone
    );
    console.log();
    console.log("Order Details:");

    order.lessons.forEach(lesson => {
        console.log(
            "ID: " + lesson.id +
            "\nTitle: " + lesson.title +
            "\nPrice: £" + lesson.price +
            "\nQuantity: " + lesson.quantity
        );
        console.log();
    });

    let collection = await db.collection("Orders");
    let result = await collection.insertOne(order);
    response.send(result);
});

// Route to update a lesson by ID
app.put("/lessons/:_id", async function (request, response) {

    var body = request.body;
    let collection = await db.collection("Lessons");
    let tempid = request.params._id;

    const query = {
        _id: new ObjectId(tempid)
    };
    const updates = {
        $set: request.body
    };
    result = await collection.updateOne(query, updates);
    response.send(result);
    console.log(result);

});

// Route to search for lessons based on a query

app.get("/search", async function (request, response) {
    const searchQuery = request.query.search;
// Check if searchQuery is provided
    if(searchQuery) {
        const collection = await db.collection("Lessons");

        const query = {
            $or: [
                { title: { $regex: searchQuery, $options: "i" } },
                { location: { $regex: searchQuery, $options: "i" } },
                { $expr: { $regexMatch: { input:{ $toString: "$Price"}, regex: searchQuery, options: "i" } } },
                { $expr: { $regexMatch: { input:{ $toString: "$Availability"}, regex: searchQuery, options: "i" } } }
            ]
        };
        // Execute the query and return the results
        const results = await collection.find(query).toArray();
        response.send(results);
    }
});




// Route to delete an order by ID
app.delete("/orders/:id", async function (req, res) {
    const query = { _id: new ObjectId(req.params.id) };
    const collection = db.collection("Orders");
    let result = await collection.deleteOne(query);
    console.log(result);
    res.send(result).status(200);

});

    app.use(function (request, response, next) {
        response.status(404).send("Request not recognised");
    });

