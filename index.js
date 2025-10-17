import express from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import pool from './src/asset/config/db.js';
import multer from "multer";
import hbs from 'hbs';
import session from "express-session";
import methodOverride from "method-override";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(methodOverride('_method'));
const port = 3002;

// Setup session
app.use(
  session({
    secret: "rahasia-super-aman",
    resave: false,
    saveUninitialized: true,
    cookie: {
      maxAge: 1000 * 60 * 5,
    },
  })
);

//helper untuk handlebars

hbs.registerHelper('splitTags', function(techString) {
  return techString.split(',').map(tag => tag.trim());
});

hbs.registerHelper('splitLines', function(desc) {
  return desc.split('\n').filter(line => line.trim() !== '');
});

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

function auth(req, res, next) {
  console.log("Session user di auth:", req.session.user);
  if (req.session && req.session.user) {
    next();
  } else {
    res.redirect('/login');
  }
}

// Pastikan folder 'public/uploads' ada
// const uploadPath = path.join(__dirname, "public", "uploads");
// if (!fs.existsSync(uploadPath)) {
//   fs.mkdirSync(uploadPath, { recursive: true });
// }

//static folder untuk hasil 
app.use("/uploads", express.static(path.join(__dirname, "public", "uploads")));
app.use("/asset", express.static(path.join(__dirname, "src", "asset")));

// Konfigurasi multer
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, "public", "uploads"));

  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + path.extname(file.originalname)); // simpan dengan timestamp 
  },
});

export const upload = multer({ storage: storage });

export const addProject = async (req, res) => {
  try {
    const { name, live_demo, description} = req.body;
    let technologies = req.body.technologies;

    if (!technologies) {
      technologies = "";
    } else if (Array.isArray(technologies)) {
      technologies = technologies.join(", ");
    }

    const image = req.file ? `/uploads/${req.file.filename}` : null;

    await pool.query(
      `INSERT INTO project (nama_project, live_demo, description, technologies) 
       VALUES ($1, $2, $3, $4)`,
      [name, live_demo, description, technologies]
    );

    res.redirect("/");
  } catch (error) {
    console.log("Request body:", req.body);
    console.log("Request file:", req.file);
    console.error("Gagal insert ke DB:", error.message);
    res.status(500).send("Terjadi kesalahan saat menambahkan project");
  }
};

// Set view engine
app.set("view engine", "hbs");
app.set("views", path.join(__dirname, "src", "views"));
app.use("/asset", express.static(path.join(__dirname, "src", "asset")));

const router = express.Router();
app.use("/project", router);


// DELETE /projects/:id
router.delete("/:id", async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query("DELETE FROM project WHERE id = $1", [id]);
   res.redirect("/");
  } catch (err) {
    res.status(500).send("Error deleting project");
  }
});

// GET edit
router.get("/:id/edit", async (req, res) => {
 const result = await pool.query("SELECT * FROM project WHERE id = $1", [req.params.id]);
  const project = result.rows[0];
  res.render("editProject", { project });
});

// POST edit
router.post("/:id/edit", async (req, res) => {
  const { id } = req.params;
  const { nama_project, description, technologies, live_demo } = req.body;

  await pool.query(
      "UPDATE project SET nama_project=$1, description=$2, technologies=$3, live_demo=$4 WHERE id=$5",
      [nama_project, description, technologies, live_demo, id]
    );
  res.redirect("/");
});

export default router;

//Routing untuk menyimpan data ke Database
app.post("/project", async (req, res) => { 
  try {
    const { name, description, technologies, image } = req.body;

    await pool.query(
      "INSERT INTO project (nama_project, live_demo, description, technologies) VALUES ($1, $2, $3, $4)",
      [name, description, technologies, image]
 );

    res.redirect("/"); 
  } catch (err) {
    console.error("Gagal menyimpan project:", err);
    res.status(500).send("Gagal menyimpan project");
  }
});

app.post("/login", async (req, res) => {
  const { username, password } = req.body;

  try {
    const result = await pool.query(
      "SELECT * FROM users WHERE username = $1 AND password = $2",
      [username, password]
    );

    if (result.rows.length > 0) {
      req.session.user = {
        id: result.rows[0].id,
        username: result.rows[0].username
      };

      console.log("User login:", req.session.user);
      res.redirect("/project"); // setelah login sukses
    } else {
      res.render("project", { error: "Username atau password salah" });
    }

  } catch (err) {
    console.error("Error login:", err);
    res.status(500).send("Terjadi kesalahan server");
  }
});

// Contoh route untuk test koneksi database
app.get('/users', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM project');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).send('Database query error');
  }
});

// Routing untuk halaman index
app.get("/", async (req, res) => {
  try {
    let result;

    if (req.query.filter === "live-demo") {
      result = await pool.query("SELECT * FROM project WHERE live_demo IS NOT NULL");
    } else {
      result = await pool.query("SELECT * FROM project");
    }

    res.render("index", { project: result.rows });
  } catch (err) {
    console.error("Gagal mengambil data project:", err);
    res.status(500).send("Gagal mengambil data project");
  }
});

//Routing
app.get("/project", auth, async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM project ORDER BY id DESC");
    res.render("project", { projects: result.rows, user: req.session.user });
  } catch (err) {
    console.error("Error executing query", err);
    res.status(500).send("Database error");
  }
});

app.get("/", (req, res) => {
  res.render("index");
});


app.get("/project", (req, res) => { 
  res.render("project");
});

app.get("/login", (req, res) => { 
  res.render("login");
});

app.get('/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/login');
  });
});

app.post("/add-project", upload.single("image"), addProject);

app.listen(port, () => {
  console.log(`Server is running at http://localhost:${port}`);
});
