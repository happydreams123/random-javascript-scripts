// Collatz Conjecture Script (BigInt, Iterative)

let x = 100n;

function algs() {
    while (x !== 1n) {
        if (x % 2n === 0n) {
            x /= 2n;
        } else {
            x = (3n * x) + 1n;
        }

        console.log(x.toString());
    }

    console.log("Done!");
}

algs();
