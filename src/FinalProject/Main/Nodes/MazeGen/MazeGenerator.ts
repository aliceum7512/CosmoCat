import {
    ANodeModel,
    ASerializable, assert, ATexture, BlinnPhongShaderAppState,
    CreatesShaderModels, SeededRandom, Vec2, Vec3
} from "../../../../anigraph";
import {TerrainShaderModel} from "../Terrain/TerrainShaderModel";
import {ABlinnPhongShaderModel} from "../../../../anigraph/rendering/shadermodels";

// @ASerializable("MazeGenerator")
/*
Contains a maze of size nxn specified by the constructor. Maze is a grid of booleans, where for (x, y):
 - (even, odd) and (odd, even) represent y-axis and x-axis aligned walls, respectively
 - (odd, odd) represent paths
 - (even, even) are corners, currently unused.
 */
export class Maze{

    private grid: boolean[][]; // true if wall, false if path
    // private visited: boolean[][];
    public size: number;
    static tt: number;


    /*
    size n for an nxn maze
     */
    constructor(size: number) {
        this.size = size;
        let gridSize = size * 2 + 1;
        this.grid = Array.from({ length: gridSize }, () => Array(gridSize).fill(true));
        // this.visited = Array.from({ length: size }, () => Array(size).fill(false));
        this.dfs(0, 0); // Start DFS from (0, 0) which is a path
    }

    /*
    Uses dfs to generate a maze by removing walls between cells when visiting.
     */
    private dfs(x: number, y: number) {
        // this.visited[y][x] = true;
        this.grid[y * 2 + 1][x * 2 + 1] = false; // Carve out a path

        const directions = this.shuffleArray([[0, -1], [1, 0], [0, 1], [-1, 0]]);
        for (const [dx, dy] of directions) {
            const nx = x + dx, ny = y + dy;

            if (this.inBounds(nx, ny) && this.grid[ny * 2 + 1][nx * 2 + 1]) {
                this.grid[y * 2 + 1 + dy][x * 2 + 1 + dx] = false; // Remove the wall
                this.dfs(nx, ny);
            }
        }
    }
    private shuffleArray(array: any[]) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
        return array;
    }
    private inBounds(x: number, y: number) {
        return x >= 0 && x < this.size && y >= 0 && y < this.size;
    }

    addExit() {
        // Randomly choose which edge to place the exit on: top, right, bottom, left
        const edge = Math.floor(Math.random() * 4);
        let x = 0, y= 0;

        switch(edge) {
            case 0: // neg y face
                x = 2 * Math.floor(Math.random() * this.size) + 1;
                y = 0;
                break;
            case 1: // pos x face
                x = this.grid[0].length - 1;
                y = 2 * Math.floor(Math.random() * this.size) + 1;
                break;
            case 2: // pos y face
                x = 2 * Math.floor(Math.random() * this.size) + 1;
                y = this.grid.length - 1;
                break;
            case 3: // neg x face
                x = 0;
                y = 2 * Math.floor(Math.random() * this.size) + 1;
                break;
        }
        // Make the selected cell a path to serve as an exit
        this.grid[y][x] = false;


    }

    /*
    Returns the (2n+1) x (2n+1) grid indicating where walls and paths are
     */
    getGrid(){
        return this.grid;
    }
}

// USAGE:
// let maze = new Maze(3);
// grid = maze.getGrid();
// for (let y = 0; y < grid.length; y++) {
//     for (let x = 0; x < grid[y].length; x++) {
//         if (grid[y][x]) {
//                 continue;
//          }
//      }
// }