import 'dotenv/config'
import { PrismaClient } from '../app/generated/prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { hash } from 'bcryptjs'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

async function main() {
  // Admin user
  const passwordHash = await hash('admin123', 10)
  await prisma.admin.upsert({
    where: { email: 'admin@mascomida.com' },
    update: {},
    create: { email: 'admin@mascomida.com', passwordHash },
  })

  // Sample products
  const products = [
    { name: 'Royal Canin Adult', description: 'Alimento completo para perros adultos de razas medianas. Fórmula equilibrada con proteínas y vitaminas.', price: 18500, category: 'seco', animalType: 'perro', weight: '15kg', stock: 20 },
    { name: 'Royal Canin Kitten', description: 'Alimento especial para gatitos en crecimiento. Rico en DHA para el desarrollo cerebral.', price: 12000, category: 'seco', animalType: 'gato', weight: '4kg', stock: 15 },
    { name: 'Pedigree Adulto Carne', description: 'Alimento húmedo en lata con carne y vegetales. Ideal como complemento o comida principal.', price: 1200, category: 'humedo', animalType: 'perro', weight: '400g', stock: 50 },
    { name: 'Whiskas Atún en salsa', description: 'Sobre de alimento húmedo con atún en salsa para gatos adultos.', price: 850, category: 'humedo', animalType: 'gato', weight: '85g x 4', stock: 40 },
    { name: 'Hueso de cuero natural', description: 'Snack natural para perros. Ayuda a la higiene dental y mantiene al perro entretenido.', price: 1500, category: 'snack', animalType: 'perro', weight: 'Unidad', stock: 30 },
    { name: 'Dreamies Salmón', description: 'Premios irresistibles para gatos con relleno cremoso de salmón. 100% irresistibles.', price: 980, category: 'snack', animalType: 'gato', weight: '60g', stock: 25 },
    { name: 'Proplan Sensitive', description: 'Alimento seco para perros con estómago sensible. Con salmón como fuente de proteína.', price: 22000, category: 'seco', animalType: 'perro', weight: '15kg', stock: 10 },
    { name: 'Hill\'s Science Diet Adulto', description: 'Nutrición científicamente probada para gatos adultos sanos. Promueve la salud digestiva.', price: 15000, category: 'seco', animalType: 'gato', weight: '7kg', stock: 12 },
  ]

  for (const product of products) {
    await prisma.product.upsert({
      where: { id: products.indexOf(product) + 1 },
      update: {},
      create: product,
    })
  }

  console.log('✅ Seed completado. Admin: admin@mascomida.com / admin123')
}

main()
  .catch(console.error)
  .finally(() => process.exit(0))
