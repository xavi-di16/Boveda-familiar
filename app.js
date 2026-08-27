// Importamos las herramientas de Firebase v12.18.0
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.18.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js";
import { getFirestore, collection, addDoc, query, where, onSnapshot } from "https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js";

// Tus llaves exactas
const firebaseConfig = {
  apiKey: "AIzaSyBfwPlMwZzgJA3Kbn4EY4Fa4SWUCsaK66E",
  authDomain: "micontra-xvr.firebaseapp.com",
  projectId: "micontra-xvr",
  storageBucket: "micontra-xvr.firebasestorage.app",
  messagingSenderId: "123959149483",
  appId: "1:123959149483:web:1a837a7a9e2753f517c8ee",
  measurementId: "G-P3BNZGCJQ4"
};

// Inicializamos Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Referencias a los elementos del HTML
const authSection = document.getElementById('authSection');
const appSection = document.getElementById('appSection');
const emailInput = document.getElementById('email');
const authPasswordInput = document.getElementById('authPassword');
const authError = document.getElementById('authError');
const passwordList = document.getElementById('passwordList');
const platformInput = document.getElementById('platformName');
const passwordValueInput = document.getElementById('passwordValue');

const checkUsername = document.getElementById('checkUsername');
const usernameValueInput = document.getElementById('usernameValue');

// Usuario actual
let currentUser = null;
let unsubscribeSnapshot = null; // Para detener la escucha de la base de datos al cerrar sesión

// ----------------- AUTENTICACIÓN ----------------- //

// Crear cuenta
document.getElementById('btnRegister').addEventListener('click', async () => {
    try {
        await createUserWithEmailAndPassword(auth, emailInput.value, authPasswordInput.value);
        emailInput.value = '';
        authPasswordInput.value = '';
        authError.textContent = '';
    } catch (error) {
        authError.textContent = "Error al crear cuenta: " + error.message;
    }
});

// Iniciar sesión
document.getElementById('btnLogin').addEventListener('click', async () => {
    try {
        await signInWithEmailAndPassword(auth, emailInput.value, authPasswordInput.value);
        emailInput.value = '';
        authPasswordInput.value = '';
        authError.textContent = '';
    } catch (error) {
        authError.textContent = "Error al iniciar sesión. Revisá los datos.";
    }
});

// Cerrar sesión
document.getElementById('btnLogout').addEventListener('click', () => {
    signOut(auth);
});

// Escuchar cambios en el estado de la sesión
onAuthStateChanged(auth, (user) => {
    if (user) {
        // Usuario logueado
        currentUser = user;
        authSection.style.display = 'none';
        appSection.style.display = 'block';
        loadPasswords(); // Cargamos sus contraseñas
    } else {
        // Nadie logueado
        currentUser = null;
        authSection.style.display = 'block';
        appSection.style.display = 'none';
        passwordList.innerHTML = '';
        if (unsubscribeSnapshot) unsubscribeSnapshot(); // Dejamos de escuchar Firestore
    }
});

// ----------------- BASE DE DATOS (FIRESTORE) ----------------- //
// Mostrar u ocultar el input de usuario
checkUsername.addEventListener('change', (e) => {
    if (e.target.checked) {
        usernameValueInput.style.display = 'block';
    } else {
        usernameValueInput.style.display = 'none';
        usernameValueInput.value = ''; // Lo vaciamos por si se arrepienten
    }
});

// Guardar nueva contraseña
document.getElementById('btnSave').addEventListener('click', async () => {
    const platform = platformInput.value.trim();
    const pass = passwordValueInput.value.trim();
    // Si la cajita está tildada, guardamos el texto; si no, guardamos vacío
    const userAccount = checkUsername.checked ? usernameValueInput.value.trim() : "";

    if (platform === "" || pass === "") {
        alert("Completá la plataforma y la contraseña");
        return;
    }

    try {
        await addDoc(collection(db, "passwords"), {
            userId: currentUser.uid,
            name: platform,
            username: userAccount, // Guardamos el nuevo campo en Firebase
            password: pass
        });
        
        // Limpiamos todo después de guardar
        platformInput.value = '';
        passwordValueInput.value = '';
        usernameValueInput.value = '';
        checkUsername.checked = false;
        usernameValueInput.style.display = 'none';
    } catch (error) {
        console.error("Error al guardar: ", error);
    }
});

// Cargar contraseñas del usuario
function loadPasswords() {
    // Filtramos para traer SOLO las del usuario actual
    const q = query(collection(db, "passwords"), where("userId", "==", currentUser.uid));

    // onSnapshot escucha los cambios en tiempo real
    unsubscribeSnapshot = onSnapshot(q, (snapshot) => {
        let passwordsArray = [];
        snapshot.forEach((doc) => {
            passwordsArray.push(doc.data());
        });

        // Ordenamos alfabéticamente por el nombre de la plataforma
        passwordsArray.sort((a, b) => a.name.localeCompare(b.name));

        // Renderizamos en el HTML
        passwordList.innerHTML = '';
        passwordsArray.forEach(item => {
            const li = document.createElement('li');
            li.style.flexDirection = 'column'; // Para que en el celu quede un dato abajo del otro
            li.style.alignItems = 'flex-start';
            li.style.gap = '8px';
            
            // Si hay usuario guardado, preparamos el HTML para mostrarlo
            let userHtml = item.username ? `<div style="font-size: 0.85rem; color: #0063B1; font-family: 'Segoe UI';">👤 ${item.username}</div>` : '';
            
            li.innerHTML = `
                <div style="display: flex; justify-content: space-between; width: 100%; align-items: center;">
                    <strong>${item.name}</strong>
                    <span>${item.password}</span>
                </div>
                ${userHtml}
            `;
            passwordList.appendChild(li);
        });
    }); 
}
