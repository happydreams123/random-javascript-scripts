//Collatz Conjecture script
const USE_RANDOM = true; //toggle true or false for random big numbers
const DIGITS = 100;

let x = 100n;

// Generate a huge random BigInt
function randomBigInt(digits) {
    let s = "";

    for (let i = 0; i < digits; i++) {
        s += Math.floor(Math.random() * 10);
    }

    return BigInt(s);
}

function algs() {
    if (USE_RANDOM) {
        const a = randomBigInt(DIGITS);
        const b = randomBigInt(DIGITS);

        x = a * b;

        console.log("A:", a.toString());
        console.log("B:", b.toString());
        console.log("Starting X:", x.toString());
    }

    let iterations = 0;

    while (x !== 1n) {
        if (x % 2n === 0n) {
            x /= 2n;
        } else {
            x = 3n * x + 1n;
        }

        iterations++;
        console.log(x.toString());
    }

    console.log("Done!");
    console.log("Iterations:", iterations);
}

algs();
