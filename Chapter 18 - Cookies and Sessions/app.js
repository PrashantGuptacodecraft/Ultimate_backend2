// Core Module
const path = require('path');
const crypto = require('crypto');

// External Module
const express = require('express');
const session = require('express-session');
const MongoDBStore = require('connect-mongodb-session')(session);
const dotenv = require('dotenv');
const envPath = path.resolve(__dirname, '..', 'Chapter 16 - Introduction to Mongos', 'views', '.env');
dotenv.config({ path: envPath });

const mongoUrl = process.env.MONGO_URL;
if (!mongoUrl) {
  throw new Error(`MONGO_URL is missing. Check the Chapter 16 env file at ${envPath}.`);
}

//Local Module
const storeRouter = require("./routes/storeRouter")
const hostRouter = require("./routes/hostRouter")
const authRouter = require("./routes/authRouter")
const rootDir = require("./utils/pathUtil");
const errorsController = require("./controllers/errors");
const { default: mongoose } = require('mongoose');

const app = express();

app.set('view engine', 'ejs');
app.set('views', 'views');

const store = new MongoDBStore({
  uri: mongoUrl,
  databaseName: 'airbnb',
  collection: 'sessions'
});
store.on('error', (err) => {
  console.error('Session store error:', err.message);
});

app.use(express.urlencoded());
app.use(session({
  secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
  resave: false,
  saveUninitialized: true,
  store
}));

app.use((req, res, next) => {
  req.isLoggedIn = req.session.isLoggedIn
  next();
})

app.use(authRouter)
app.use(storeRouter);
app.use("/host", (req, res, next) => {
  if (req.isLoggedIn) {
    next();
  } else {
    res.redirect("/login");
  }
});
app.use("/host", hostRouter);

app.use(express.static(path.join(rootDir, 'public')))

app.use(errorsController.pageNotFound);

const PORT = process.env.PORT || 3000;

mongoose.connect(mongoUrl, { dbName: 'airbnb' }).then(() => {
  console.log('Connected to Mongo');
  app.listen(PORT, () => {
    console.log(`Server running on address http://localhost:${PORT}`);
  });
}).catch(err => {
  console.log('Error while connecting to Mongo: ', err);
});
