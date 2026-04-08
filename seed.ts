import { collection, addDoc, getDocs, query, limit } from 'firebase/firestore';
import { db } from './src/firebase';

const sampleProducts = [
  {
    name: "Aether Headphones",
    description: "Premium noise-canceling wireless headphones with spatial audio.",
    price: 349,
    category: "Tech",
    image: "https://picsum.photos/seed/headphones/800/1000",
    rating: 4.9,
    stock: 50
  },
  {
    name: "Lumina Smart Watch",
    description: "Elegant fitness tracker with sapphire glass and 10-day battery.",
    price: 299,
    category: "Tech",
    image: "https://picsum.photos/seed/watch/800/1000",
    rating: 4.7,
    stock: 100
  },
  {
    name: "Minimalist Silk Shirt",
    description: "Hand-crafted 100% mulberry silk shirt in ivory.",
    price: 180,
    category: "Apparel",
    image: "https://picsum.photos/seed/shirt/800/1000",
    rating: 4.8,
    stock: 30
  },
  {
    name: "Ceramic Pour-Over Set",
    description: "Minimalist matte black ceramic coffee dripper and carafe.",
    price: 85,
    category: "Home",
    image: "https://picsum.photos/seed/coffee/800/1000",
    rating: 4.9,
    stock: 20
  },
  {
    name: "Sculptural Glass Vase",
    description: "Hand-blown amber glass vase with organic curves.",
    price: 120,
    category: "Home",
    image: "https://picsum.photos/seed/vase/800/1000",
    rating: 4.6,
    stock: 15
  },
  {
    name: "Merino Wool Throw",
    description: "Ultra-soft sustainable merino wool blanket in charcoal.",
    price: 210,
    category: "Home",
    image: "https://picsum.photos/seed/blanket/800/1000",
    rating: 5.0,
    stock: 10
  }
];

async function seed() {
  const q = query(collection(db, 'products'), limit(1));
  const snapshot = await getDocs(q);
  
  if (snapshot.empty) {
    console.log("Seeding products...");
    for (const p of sampleProducts) {
      await addDoc(collection(db, 'products'), p);
    }
    console.log("Seeding complete.");
  } else {
    console.log("Products already exist, skipping seed.");
  }
}

seed().catch(console.error);
