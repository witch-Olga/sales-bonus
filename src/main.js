/**
 * Функция для расчета выручки
 * @param purchase запись о покупке
 * @param _product карточка товара
 * @returns {number}
 */
function calculateSimpleRevenue(purchase, _product) {
   // @TODO: Расчет выручки от операции
   const { discount, sale_price, quantity } = purchase;
   let revenue = sale_price * quantity * (1 - discount / 100);
   return revenue;
}

/**
 * Функция для расчета бонусов
 * @param index порядковый номер в отсортированном массиве
 * @param total общее число продавцов
 * @param seller карточка продавца
 * @returns {number}
 */
function calculateBonusByProfit(index, total, seller) {
    // @TODO: Расчет бонуса от позиции в рейтинге
    const { profit } = seller; //Получаем свойства profit из объекта seller

    if(index === 0) {
        BonusByProfit = profit * 0.15;
    } else if(index === 1 || index === 2) {
        BonusByProfit = profit * 0.1;
    } else if(index === total - 1) {
        BonusByProfit = 0;
    } else {
        BonusByProfit = profit * 0.05;
    }
    return BonusByProfit;
}

/**
 * Функция для анализа данных продаж
 * @param data
 * @param options
 * @returns {{revenue, top_products, bonus, name, sales_count, profit, seller_id}[]}
 */
function analyzeSalesData(data, options) {
    // @TODO: Проверка входных данных
    if (!data
        || !Array.isArray(data.sellers)
        || data.sellers.length === 0
    ) {
        throw new Error('Некорректные входные данные о продавце');
    } 

    if (!data
        || !Array.isArray(data.products)
        || data.products.length === 0
    ) {
        throw new Error('Некорректные входные данные о товаре');
    }  
    
    if (!data
        || !Array.isArray(data.purchase_records)
        || data.purchase_records.length === 0
    ) {
        throw new Error('Некорректные входные данные о продажах');
    }     

    // @TODO: Проверка наличия опций
    const { calculateRevenue, calculateBonus } = options; // Сюда передадим функции для расчётов
    if (!calculateRevenue || !calculateBonus) {
        throw new Error('Чего-то не хватает');
    }

    // @TODO: Подготовка промежуточных данных для сбора статистики
    const sellerStats = data.sellers.map(seller => ({
       // Заполним начальными данными
        seller_id: seller.id,           // ID продавца
        name: `${seller.first_name} ${seller.last_name}`, // Имя и фамилия
        revenue: 0,                     // Общая выручка (пока 0)
        profit: 0,                      // Прибыль (пока 0)
        sales_count: 0,                 // Количество продаж (пока 0)
        top_products: [],                // Топ‑10 товаров (пока пустой массив)
        bonus: 0,                        // Бонус (пока 0)
        products_sold: {}                // Все проданные товары 
    }));    

    // @TODO: Индексация продавцов и товаров для быстрого доступа
    const sellerIndex = data.sellers.reduce((result, item) => ({
        ...result,
        [item.id]: item
    }), {});
    const productIndex = data.products.reduce((result, item) => ({
        ...result,
        [item.sku]: item
    }), {});

    // @TODO: Расчет выручки и прибыли для каждого продавца
    data.purchase_records.forEach(record => { // Чек 
        let total_amount = 0; // Накопленная прибыль по этому чеку
        let total_revenue = 0; // Накопленная выручка
        
        const seller = sellerIndex[record.seller_id]; 
        if (!seller) return; // Защита, если продавец не найден

        // Инициализируем products_sold, если его еще нет
        if (!seller.products_sold) {
            seller.products_sold = {};
        }

        //Увеличиваем количество продаж именно для ЭТОГО продавца
        // Ищем индекс этого продавца в массиве sellerStats, чтобы обновить данные
        const statsIndex = sellerStats.findIndex(s => s.seller_id === seller.id);
        if (statsIndex !== -1) {
            sellerStats[statsIndex].sales_count += 1; // Увеличить количество продаж 
        }        

        // Расчёт прибыли для каждого товара
        record.items.forEach(item => {
            const product = productIndex[item.sku]; // Товар

            // Проверка: найден ли товар вообще
            if (!product) {
                console.warn(`Товар с SKU ${item.sku} не найден в каталоге`);
                return;
            }

            const cost = product.purchase_price * item.quantity; // Посчитать себестоимость (cost) товара как product.purchase_price, умноженную на количество товаров из чека
            
            const revenue = calculateSimpleRevenue(item, product); // Посчитать выручку (revenue) с учётом скидки через функцию calculateRevenue
            const profit = revenue - cost; // Посчитать прибыль: выручка минус себестоимость
            total_amount += profit; // Увеличить общую накопленную прибыль (profit) у продавца  
            total_revenue += revenue; // Увеличиваем выручку
            

            // Учёт количества проданных товаров
            if (!sellerStats[statsIndex].products_sold[item.sku]) {
                sellerStats[statsIndex].products_sold[item.sku] = 0;
            }
            // По артикулу товара увеличить его проданное количество у продавца
            sellerStats[statsIndex].products_sold[item.sku] += item.quantity;
           });

        if (statsIndex !== -1) {
            sellerStats[statsIndex].profit += total_amount;
            sellerStats[statsIndex].revenue += total_revenue;
        }
     });     

    // @TODO: Сортировка продавцов по прибыли
    sellerStats.sort((a, b) => b.profit - a.profit); 

    // @TODO: Назначение премий на основе ранжирования
    sellerStats.forEach((seller, index) => {
        seller.bonus = calculateBonusByProfit(index, sellerStats.length, seller); // Считаем бонус
        
        if (!seller || !seller.products_sold) {
            return;
        }
        
        const productsArray = Object.entries(seller.products_sold).map(([sku, quantity]) => ({ sku, quantity }));

        const sortedProducts = productsArray.sort((a, b) => b.quantity - a.quantity);
        const top10Products = sortedProducts.slice(0, 10); // Формируем топ-10 товаров
        seller.top_products = top10Products;
    });

    // @TODO: Подготовка итоговой коллекции с нужными полями
    return sellerStats.map(seller => ({
        seller_id: seller.seller_id, // Строка, идентификатор продавца
        name: seller.name, // Строка, имя продавца
        revenue: + seller.revenue.toFixed(2), // Число с двумя знаками после точки, выручка продавца
        profit: + seller.profit.toFixed(2), // Число с двумя знаками после точки, прибыль продавца
        sales_count: seller.sales_count, // Целое число, количество продаж продавца
        top_products: seller.top_products, // Массив объектов вида: { "sku": "SKU_008","quantity": 10}, топ-10 товаров продавца
        bonus: + seller.bonus.toFixed(2) // Число с двумя знаками после точки, бонус продавца
    })); 
}
