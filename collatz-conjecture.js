//Collatz Conjecture Script

let x = 100; //Replace with any natural number desired

function algs() {
    if ((x % 2) === 0) {
        x = x / 2;
    } else {
        x = (3 * x) + 1;
    }

    if (x !== 1) {
        console.log(x);
        algs();
    } else {
        console.log("Done!");
    }
}

algs();
